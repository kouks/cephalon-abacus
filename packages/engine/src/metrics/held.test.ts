import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { attackOf, simulateBuild } from '@/testing/metrics';

/** A conditional on a trigger no fight of one weapon meets, so it stays as the scenario sets it. */
const DAMAGED = {
  trigger: 'onDamaged',
  target: 'self',
  stacks: { max: 3, perTrigger: 1, decay: 'one', duration: 20 },
};

const AVENGER = mod('avenger', [add('damage.base', 1, { condition: DAMAGED })]);
const buff = (id: string, change: object = {}) =>
  mod(id, [add('damage.base', 0.5)], { kind: 'buff', ...change });

const heldAt = (state: unknown) => ({
  conditionals: { all: 'off', overrides: [{ sourceId: 'avenger', trigger: 'onDamaged', state }] },
});

/** As Resupply: extra hits a reload ends, and a cast that can take its place. */
const RESUPPLY = mod('resupply', [], {
  kind: 'buff',
  reloadsByCast: true,
  spawns: [
    {
      ...{ id: 'resupply', pct: 0.25, damageType: 'heat', clearedByReload: true },
      ...{ procRule: 'always', critRule: 'never', factionRule: 'again', notOnBatteries: true },
    },
  ],
});

/** A form that a heavy attack at 2x turns on, for 6 s. */
const MELEE_FORM = {
  melee: { range: 2.9, comboDuration: 5, followThrough: 0.6, stanceClass: 'heavy-blade' },
  incarnon: {
    attacks: [],
    charge: { source: 'heavyAtCombo', combo: 2, duration: 6 },
    evolutions: [],
  },
};

const ALL_ON = { conditionals: { all: 'on', overrides: [] } };

type Change = Omit<NonNullable<Parameters<typeof simulateBuild>[0]>, 'modules'>;

const fight = (modules: readonly { readonly id: string }[], change: Change = {}) =>
  simulateBuild({ modules, ...change, scenario: { duration: 10, ...change.scenario } });

const keysHeld = (...of: Parameters<typeof fight>) =>
  fight(...of).timeline.held.map(({ key }) => key);

describe('what is on all fight (BIBLE §13, ABA-427)', () => {
  it('has a held conditional at its set stacks, as one step, and up all fight', () => {
    const { timeline, summary } = fight([AVENGER], { build: heldAt({ stacks: 2 }) });
    expect(timeline.switches).toEqual([]);
    expect(timeline.held).toEqual([
      {
        key: 'avenger onDamaged',
        source: { id: 'avenger', name: 'avenger' },
        most: 3,
        steps: [{ t: 0, value: 2 }],
      },
    ]);
    const source = { id: 'avenger', name: 'avenger' };
    const up = { kind: 'switch', key: 'avenger onDamaged', source, share: 1, stacks: 2 };
    expect(summary.uptime).toContainEqual(up);
  });

  it('has none of one set off', () => {
    expect(keysHeld([AVENGER], { build: heldAt('off') })).toEqual([]);
  });

  it('has a buff with no conditional as on, beside the switches that earn stacks', () => {
    const condition = { ...DAMAGED, trigger: 'onKill' };
    const killing = buff('killing', { effects: [add('damage.base', 1, { condition })] });
    const serration = mod('serration', [add('damage.base', 1.65)]);
    const { timeline } = fight([serration, killing, buff('roar')], { build: ALL_ON });
    expect(timeline.switches.map(({ source }) => source.id)).toEqual(['killing']);
    expect(timeline.held).toEqual([
      {
        ...{ key: 'roar', source: { id: 'roar', name: 'roar' }, most: 1 },
        steps: [{ t: 0, value: 1 }],
      },
    ]);
  });

  it('leaves out a buff another excludes, and one that gives the weapon nothing', () => {
    const two = [buff('roar'), buff('subsumed')].map((each) => ({ ...each, exclusiveGroup: 'r' }));
    expect(keysHeld([...two, buff('forge', { effects: [] })])).toEqual(['roar']);
  });

  it('leaves out what another only requires, and what a fight sets shot by shot', () => {
    const condition = { ...DAMAGED, trigger: 'onWeakPointHit', requires: ['whileAiming'] };
    const scope = mod('scope', [add('damage.base', 1, { condition })]);
    const first = { trigger: 'whileFirstInMagazine', target: 'self' };
    const chamber = mod('chamber', [add('damage.base', 1, { condition: first })]);
    expect(keysHeld([scope, chamber], { build: { ...ALL_ON, aiming: true } })).toEqual([]);
  });

  it('has a form’s bonus only where the fight doesn’t turn the form on', () => {
    const condition = { trigger: 'incarnonFormActive', target: 'self' };
    const line = mod('line', [add('damage.base', 1, { condition })]);
    const heavy = attackOf('heavy', {
      ...{ trigger: 'charge', chargeTime: 0.5, afterCharge: 'fireDelay' },
      flags: ['heavy'],
    });
    const of = { attacks: [attackOf('normal'), heavy], weaponChange: MELEE_FORM };
    expect(keysHeld([line], { ...of, build: ALL_ON })).toEqual(['line incarnonFormActive']);
    expect(keysHeld([line], { ...of, build: { ...ALL_ON, heavyAt: 'form' } })).toEqual([]);
  });

  it('ends what a reload ends at the first one, but where casting it is the reload', () => {
    const { timeline, summary } = fight([RESUPPLY]);
    const reload = timeline.events.find(({ kind }) => kind === 'reload');
    expect(reload?.t).toBeGreaterThan(0);
    expect(timeline.held[0]?.steps).toEqual([
      { t: 0, value: 1 },
      { t: reload?.t, value: 0 },
    ]);
    const up = summary.uptime.find(({ kind }) => kind === 'switch');
    expect(up?.share).toBeCloseTo((reload?.t ?? 0) / 10, 9);
    const cast = fight([RESUPPLY], { build: { reloadByCast: true } }).timeline;
    expect(cast.held[0]?.steps).toEqual([{ t: 0, value: 1 }]);
  });

  it('leaves out extra hits a battery weapon doesn’t have', () => {
    const ammo = { magazine: 45, reloadStyle: 'battery', regenRate: 10, regenDelay: 1 };
    expect(keysHeld([RESUPPLY], { weaponChange: { ammo } })).toEqual([]);
  });
});
