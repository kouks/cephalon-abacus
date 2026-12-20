import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import type { AttackMetrics } from '#engine/api.ts';
import { evaluate, simulate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

type Asked = {
  readonly weaponId: string;
  readonly attackId: string;
  readonly modules?: readonly string[];
  readonly evolutions?: readonly string[];
  readonly combo?: number;
  readonly all?: 'on' | 'off';
  /** An evolution's condition, which starts off, set on by hand. */
  readonly met?: undefined | { readonly sourceId: string; readonly trigger: string };
  readonly statuses?: Readonly<Record<string, number>>;
  readonly stance?: { readonly id: string; readonly combo: string };
};

const scenarioOf = (asked: Asked) => {
  const {
    modules = [],
    evolutions = [],
    combo = 0,
    all = 'on',
    statuses = {},
    met,
    ...rest
  } = asked;
  const overrides = met === undefined ? [] : [{ ...met, state: 'on' }];
  return scenarioSchema.parse({
    ...scenario,
    build: {
      ...scenario.build,
      ...rest,
      modules: modules.map((moduleId) => ({ moduleId })),
      evolutions,
      conditionals: { all, overrides },
      combo,
    },
    enemy: { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [], statuses },
    aim: { head: 0, body: 1 },
    distance: 0,
    duration: 60,
  });
};

const modeOf = (asked: Asked) =>
  must(
    evaluate(scenarioOf(asked), library).byAttack.find(
      ({ attackId }) => attackId === asked.attackId,
    ),
    asked.attackId,
  );

type Shot = AttackMetrics['shots'][number]['shot'];

/** A factor of a shot's first hit, or undefined where it has none. */
const factorOf = ({ hits }: Shot, wanted: string) =>
  hits[0]?.hit.trace.factors.find(({ name }) => name === wanted)?.value;

/** A shot of the form, all of its pellets, without crits and before its types are rounded. */
const shotOf = (asked: Asked, id: string) => {
  const { shot } = must(
    modeOf(asked).shots.find(({ attackId }) => attackId === id),
    id,
  );
  const base = factorOf(shot, 'base') ?? 0;
  return { base, pellets: shot.pellets };
};

const AXE: Asked = { weaponId: 'ack-brunt', attackId: 'slide' };
const DAGGER: Asked = { weaponId: 'ceramic-dagger', attackId: 'heavy' };
const BLADE: Asked = { weaponId: 'hate', attackId: 'normal' };
const RAPIER: Asked = { weaponId: 'destreza', attackId: 'heavy' };

/** Its base damage with these, over what it is in the form alone. */
const gain = (asked: Asked, id: string, rest: Partial<Asked>) =>
  shotOf({ ...asked, ...rest }, id).base / shotOf(asked, id).base;

/** What each Condition Overload stack of a Genesis weapon's shot gives, to 1/32 of the multiplier. */
const ONE_STATUS = { modules: ['condition-overload'], statuses: { knockback: 1 } };

describe('the shots a melee Genesis form sends (their pages, ABA-482)', () => {
  it.each([
    ['spectral-axe', AXE, { base: 149, pellets: 1 }],
    ['spectral-axe-explosion', AXE, { base: 303, pellets: 1 }],
    ['spectral-dagger', DAGGER, { base: 350, pellets: 2 }],
    ['spectral-dagger-explosion', DAGGER, { base: 350, pellets: 2 }],
    ['spectral-blade', BLADE, { base: 130, pellets: 1 }],
    ['spectral-blade-explosion', BLADE, { base: 130, pellets: 1 }],
  ] as const)('have the %s at its page’s damage, in the form alone', (id, asked, shot) => {
    expect(shotOf(asked, id)).toEqual(shot);
    expect(shotOf({ ...asked, all: 'off' }, id).pellets).toBe(0);
  });

  it('miss Pressure Point and Evolution II, and take universal damage', () => {
    for (const [asked, id, evolution] of [
      [AXE, 'spectral-axe', 'ack-brunt-templars-wrath'],
      [DAGGER, 'spectral-dagger', 'ceramic-dagger-gun-and-blade'],
      [BLADE, 'spectral-blade', 'hate-swordsmans-flourish'],
    ] as const) {
      expect(gain(asked, id, { modules: ['primed-pressure-point'] })).toBeCloseTo(1, 9);
      expect(gain(asked, id, { evolutions: [evolution] })).toBeCloseTo(1, 9);
      expect(gain(asked, id, { modules: ['holster-amp'] })).toBeCloseTo(1.6, 9);
    }
  });

  it('take Condition Overload on the hit, not on the explosion', () => {
    for (const [asked, id] of [
      [AXE, 'spectral-axe'],
      [DAGGER, 'spectral-dagger'],
      [BLADE, 'spectral-blade'],
    ] as const) {
      expect(gain(asked, id, ONE_STATUS)).toBeCloseTo(1.8, 3);
      expect(gain(asked, `${id}-explosion`, ONE_STATUS)).toBeCloseTo(1, 9);
    }
  });

  it('are × the combo where a heavy attack sends them, not a slide or a swing', () => {
    const times = (asked: Asked, id: string) => {
      const { shot } = must(
        modeOf({ ...asked, combo: 100 }).shots.find(({ attackId }) => attackId === id),
        id,
      );
      return factorOf(shot, 'combo');
    };
    expect(times(DAGGER, 'spectral-dagger-explosion')).toBe(6);
    expect(times(RAPIER, 'spectral-rapiers')).toBe(6);
    expect(times(AXE, 'spectral-axe')).toBeUndefined();
    expect(times(BLADE, 'spectral-blade')).toBeUndefined();
  });

  it('come with a heavy attack of a fight once one at 6x turns the form on', () => {
    const burns = (combo: number) =>
      simulate(scenarioOf({ ...DAGGER, all: 'off', combo }), library).summary.uptime.some(
        (each) => each.kind === 'status' && each.status === 'ignite',
      );
    expect(burns(100)).toBe(true);
    expect(burns(0)).toBe(false);
  });
});

describe('the Ceramic Dagger’s evolutions on its daggers (its page, ABA-482)', () => {
  const taking = (name: string, trigger: string): Asked => {
    const sourceId = `ceramic-dagger-${name}`;
    return { ...DAGGER, evolutions: [sourceId], met: { sourceId, trigger } };
  };

  it('add the +80 of a shield break, not the +120', () => {
    const asked = taking('breachers-opportunity', 'onShieldBreak');
    expect(shotOf(asked, 'spectral-dagger').base).toBeCloseTo(350 + 80, 6);
    expect(shotOf({ ...asked, met: undefined }, 'spectral-dagger').base).toBeCloseTo(350, 6);
  });

  it('have Red Right Hand on one dagger of the two, so half on each, and on no explosion', () => {
    const mode = modeOf(taking('red-right-hand', 'onWeaponSwap'));
    const critical = (id: string) =>
      mode.shots.find(({ attackId }) => attackId === id)?.shot.hits[0]?.hit.crit.multiplier.value;
    expect(critical('heavy')).toBeCloseTo(3.5, 2);
    expect(critical('spectral-dagger')).toBeCloseTo(2.5, 2);
    expect(critical('spectral-dagger-explosion')).toBeCloseTo(1.5, 2);
  });
});

describe('Hate’s blades in a combo (its page, ABA-482)', () => {
  /** What a stance hit sends, each at its stance multiplier. */
  const sentBy = ({ attack }: { readonly attack: AttackMetrics }) =>
    attack.shots
      .filter(({ attackId }) => attackId !== 'normal')
      .map(({ attackId, shot }) => [attackId, factorOf(shot, 'stance')]);
  const swings = (combo: string) => {
    const asked = scenarioOf({ ...BLADE, stance: { id: 'reaping-spiral', combo } });
    const { stance } = evaluate(asked, library);
    return must(stance, 'A stance combo').swings.map(({ hits }) => hits.map(sentBy));
  };
  const blade = (multiplier: number) => [
    ['spectral-blade', multiplier],
    ['spectral-blade-explosion', multiplier],
  ];

  it('are one a swing of its neutral and forward combos, × the swing’s multiplier', () => {
    expect(swings('neutral')).toEqual([[blade(4), []], [blade(3), []], [blade(5)]]);
    expect(swings('forward')).toEqual([[blade(2)], [blade(1)], [blade(3)]]);
  });

  it('are none of its blocking combos', () => {
    expect(swings('block').flat(2)).toEqual([]);
    expect(swings('forward-block').flat(2)).toEqual([]);
  });
});

describe('the Destreza’s rapiers (its page, ABA-482)', () => {
  it.each([
    ['destreza', 711],
    ['destreza-prime', 765],
  ])(
    'are 5 of the %s’s heavy attack, %d damage each, twice that with the form’s +100%%',
    (weaponId, base) => {
      const shot = shotOf({ ...RAPIER, weaponId }, 'spectral-rapiers');
      expect(shot.base).toBeCloseTo(2 * base, 6);
      expect(shot.pellets).toBe(5);
      expect(shotOf({ ...RAPIER, weaponId, all: 'off' }, 'spectral-rapiers').pellets).toBe(0);
    },
  );

  it('take melee’s damage mods, and twice Condition Overload’s bonus', () => {
    const rapiers = (rest: Partial<Asked>) =>
      shotOf({ ...RAPIER, ...rest }, 'spectral-rapiers').base;
    expect(rapiers({ modules: ['primed-pressure-point'] })).toBeCloseTo(711 * (2 + 1.65), 6);
    expect(rapiers(ONE_STATUS) / 711).toBeCloseTo(2 + 2 * 0.8, 2);
  });

  it('take nothing of Evolution II’s base damage, as its swings don’t', () => {
    const evolutions = ['destreza-weighted-impetus'];
    expect(gain(RAPIER, 'spectral-rapiers', { evolutions })).toBeCloseTo(1, 9);
    expect(gain(RAPIER, 'heavy', { evolutions })).toBeCloseTo(1, 9);
  });
});
