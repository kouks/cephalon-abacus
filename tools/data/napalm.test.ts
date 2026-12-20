import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';
import { buildAttack } from '#engine/build/buildAttack.ts';
import { makeLoadout } from '#engine/build/loadout.ts';

import { realAttack, realLibrary as library } from './realAttack.ts';

const GUNNER = { id: 'heavy-gunner', level: 150, steelPath: true, modifiers: [] };

const NAPALM = 'nightwatch-napalm';
const GRENADES = 'napalm-grenades';

const napalmOf = (modules: readonly string[] = [], weaponId = 'ogris') =>
  realAttack(weaponId, NAPALM, { modules: [NAPALM, ...modules] });

const damageOf = ({ composition }: ReturnType<typeof realAttack>) =>
  Object.fromEntries([...composition.types].map(([type, { damage }]) => [type, damage]));

describe('Nightwatch Napalm (its page, ABA-642)', () => {
  it('burns for 150 Heat, 6 times a second apart, in 90% of the rocket’s radius', () => {
    const { attack, stats } = napalmOf();
    expect(damageOf(napalmOf())).toEqual({ heat: 150 });
    expect(attack.repeats).toEqual({ count: 6, every: 1 });
    expect(attack.aoe).toEqual({ radius: 7.1 * 0.9, centerPct: 1, edgePct: 1 });
    expect(stats.statusChance.value).toBe(0.68);
    expect(stats.statusDuration.value).toBe(0.5);
  });

  it('takes base damage mods, and no element, critical or status chance', () => {
    const napalm = napalmOf([
      'serration',
      'hellfire',
      'infected-clip',
      'point-strike',
      'rifle-aptitude',
    ]);
    expect(Object.keys(damageOf(napalm))).toEqual(['heat']);
    expect(damageOf(napalm)['heat']).toBeCloseTo(150 * 2.65, 6);
    expect(napalm.stats.critChance.value).toBe(0);
    expect(napalm.stats.statusChance.value).toBe(0.68);
  });

  it('is wider with Firestorm, and as wide as ever with Primary Compression', () => {
    expect(napalmOf(['firestorm']).stats.aoeRadius?.value).toBeCloseTo(7.1 * 0.9 * 1.24, 6);
    expect(napalmOf(['primary-compression']).stats.aoeRadius?.value).toBeCloseTo(7.1 * 0.9, 6);
  });

  it('is there once for each rocket multishot brings', () => {
    expect(napalmOf(['split-chamber']).stats.multishot.value).toBeCloseTo(1.9, 9);
  });

  it('takes a Kuva Ogris’s bonus as Heat, whatever its element', () => {
    const progenitor = { element: 'toxin', pct: 0.6 };
    const modules = [{ moduleId: NAPALM }];
    const build = { ...scenario.build, weaponId: 'kuva-ogris', modules, progenitor };
    const loadout = makeLoadout(scenarioSchema.parse({ ...scenario, build }), library);
    const napalm = must(
      loadout.weapon.attacks.find(({ id }) => id === NAPALM),
      'Napalm',
    );
    expect(damageOf(buildAttack(loadout, napalm))).toEqual({ heat: 240 });
  });

  it('burns on for its seconds by rank', () => {
    const ticksAt = (rank: number) =>
      realAttack('ogris', NAPALM, { modules: [{ moduleId: NAPALM, rank }] }).attack.repeats?.count;
    expect([0, 2, 5].map(ticksAt)).toEqual([1, 3, 6]);
  });

  it('keeps burning where a rocket landed, on those beside its target too', () => {
    const { timeline, trace } = simulate(
      scenarioSchema.parse({
        ...scenario,
        build: { ...scenario.build, weaponId: 'ogris', modules: [{ moduleId: NAPALM }] },
        enemy: GUNNER,
        distance: 10,
        duration: 8,
        group: {
          placed: [0, 6, 7].map((x) => ({ id: 'heavy-gunner', x, y: 10 })),
          targeting: { rule: 'value' },
        },
      }),
      library,
    );
    const isBurn = ({ factors }: (typeof trace)[number]) =>
      factors.some(({ name, value }) => name === 'base' && value === 150);
    const first = trace.filter((hit) => isBurn(hit) && (hit.firedAt ?? hit.t) === trace[0]?.t);
    expect(new Set(first.map(({ t }) => t - must(trace[0], 'A hit').t)).size).toBe(6);
    const [, at6, at7] = must(timeline.group, 'A group').enemies.map(({ taken }) => taken.splash);
    expect(at6).toBeGreaterThan(must(at7, 'The third'));
  });
});

describe('Napalm Grenades (its page, ABA-642)', () => {
  const of = (attackId: string, modules: readonly string[] = []) =>
    realAttack('penta', attackId, { modules: [GRENADES, ...modules] });

  it('turns all the grenade deals to Heat, at +30 status chance', () => {
    expect(damageOf(of('grenade-impact'))).toEqual({ heat: 75 });
    expect(damageOf(of('grenade-detonation'))).toEqual({ heat: 350 });
    expect(of('grenade-detonation').stats.statusChance.value).toBeCloseTo(0.4, 9);
  });

  it('makes Gas with Toxin, but for the 100 Heat of a direct hit, which always procs', () => {
    expect(Object.keys(damageOf(of('grenade-detonation', ['infected-clip'])))).toEqual(['gas']);
    const direct = of(GRENADES, ['infected-clip']);
    expect(damageOf(direct)).toEqual({ heat: 100 });
    expect(direct.attack.forcedProcs).toEqual([{ status: 'ignite', count: 1 }]);
  });
});
