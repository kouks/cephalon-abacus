import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate, simulate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

type With = {
  readonly attackId?: string;
  readonly modules?: readonly string[];
  readonly evolutions?: readonly string[];
  readonly all?: 'on' | 'off';
  readonly combo?: number;
  /** Enemies on its spikes, for this evolution. */
  readonly impaledFor?: string;
};

const scenarioOf = (asked: With) => {
  const { attackId = 'normal', modules = [], evolutions = [], all = 'on', combo = 0 } = asked;
  const overrides =
    asked.impaledFor === undefined
      ? []
      : [{ sourceId: asked.impaledFor, trigger: 'whileImpaled', state: 'on' }];
  return scenarioSchema.parse({
    ...scenario,
    build: {
      ...scenario.build,
      ...{ weaponId: 'ruvox', attackId, combo, evolutions },
      modules: modules.map((moduleId) => ({ moduleId })),
      conditionals: { all, overrides },
    },
    enemy: { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] },
    aim: { head: 0, body: 1 },
    duration: 30,
  });
};

const modeOf = (asked: With) => {
  const { byAttack } = evaluate(scenarioOf(asked), library);
  const wanted = asked.attackId ?? 'normal';
  return must(
    byAttack.find(({ attackId }) => attackId === wanted),
    wanted,
  );
};

/** Each type's damage before it is rounded. */
const typesOf = (asked: With) =>
  Object.fromEntries(
    [...modeOf(asked).composition.types].map(([type, { ratio }]) => [type, ratio] as const),
  );

describe('Ruvox’s form (its page, ABA-485)', () => {
  it('deals Puncture where it dealt Impact, on its swings, heavy attacks, slides and slams', () => {
    for (const attackId of ['normal', 'heavy', 'slide', 'slam']) {
      expect(Object.keys(typesOf({ attackId, all: 'off' }))).toEqual(['impact']);
      expect(Object.keys(typesOf({ attackId }))).toEqual(['puncture']);
      expect(modeOf({ attackId }).perShot).toBeCloseTo(modeOf({ attackId, all: 'off' }).perShot, 6);
    }
    expect(Object.keys(typesOf({ attackId: 'heavy-slam' }))).toEqual(['blast']);
  });

  it('takes Puncture mods and no Impact mods, and the other way round out of it', () => {
    const gain = (all: 'on' | 'off', module: string) =>
      modeOf({ all, modules: [module] }).perShot / modeOf({ all }).perShot;
    expect(gain('on', 'auger-strike')).toBeGreaterThan(1.5);
    expect(gain('on', 'heavy-trauma')).toBeCloseTo(1, 9);
    expect(gain('off', 'auger-strike')).toBeCloseTo(1, 9);
    expect(gain('off', 'heavy-trauma')).toBeGreaterThan(1.5);
  });

  it('has -35% attack speed times its mods’', () => {
    const rate = (asked: With) => modeOf(asked).stats.fireRate.value;
    const modules = ['fury'];
    expect(rate({ modules }) / rate({ modules, all: 'off' })).toBeCloseTo(0.65, 9);
  });

  it('weakens the enemy in a fight once a heavy attack at 6x turns it on', () => {
    const weakens = (combo: number) =>
      simulate(scenarioOf({ attackId: 'heavy', all: 'off', combo }), library).summary.uptime.some(
        (each) => each.kind === 'status' && each.status === 'weakened',
      );
    expect(weakens(100)).toBe(true);
    expect(weakens(0)).toBe(false);
  });
});

describe('Ruvox’s evolutions (its page, ABA-485)', () => {
  it('add +35% status chance on impaled enemies, after its mods', () => {
    const evolutions = ['ruvox-vulnerability-serum'];
    const chance = (asked: With) => modeOf({ evolutions, ...asked }).stats.statusChance.value;
    expect(chance({})).toBeCloseTo(0.2, 9);
    const impaledFor = 'ruvox-vulnerability-serum';
    expect(chance({ impaledFor })).toBeCloseTo(0.55, 9);
    expect(chance({ impaledFor, modules: ['melee-prowess'] })).toBeCloseTo(0.2 * 1.9 + 0.35, 9);
  });

  it('widen its slams by 60%', () => {
    const radius = (evolutions: readonly string[], attackId: string) =>
      modeOf({ attackId, evolutions }).stats.aoeRadius?.value;
    expect(radius([], 'slam')).toBeCloseTo(8, 9);
    expect(radius(['ruvox-seismic-slam'], 'slam')).toBeCloseTo(12.8, 9);
    expect(radius(['ruvox-seismic-slam'], 'heavy-slam')).toBeCloseTo(14.4, 9);
  });
});
