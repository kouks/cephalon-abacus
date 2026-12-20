import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import type { Scenario } from '#data/schema/scenario.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

type Shot = { readonly weaponId: string; readonly sentBy: string; readonly id: string };

const AGENDUS: Shot = { weaponId: 'tenet-agendus', sentBy: 'heavy', id: 'heavy' };
const GRIGORI: Shot = { weaponId: 'tenet-grigori', sentBy: 'second-heavy', id: 'energy-disk' };
const CAUSTACYST: Shot = { weaponId: 'caustacyst', sentBy: 'heavy', id: 'corrosive-wave' };

type With = {
  readonly modules?: readonly string[];
  readonly combo?: number;
  readonly statuses?: NonNullable<Scenario['enemy']['statuses']>;
};

/** A hit of the shot on a neutral target, without crits. */
const white = (
  { weaponId, sentBy, id }: Shot,
  { modules = [], combo = 0, statuses = {} }: With = {},
) => {
  const met = scenarioSchema.parse({
    ...scenario,
    build: {
      ...scenario.build,
      weaponId,
      attackId: sentBy,
      modules: modules.map((moduleId) => ({ moduleId })),
      conditionals: { all: 'on', overrides: [] },
      combo,
    },
    enemy: { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [], statuses },
    aim: { head: 0, body: 1 },
    distance: 0,
  });
  const mode = evaluate(met, library).byAttack.find(({ attackId }) => attackId === sentBy);
  const { hit } = must(
    mode?.shots.find(({ attackId }) => attackId === id)?.shot.hits[0],
    `No ${id} hit`,
  );
  return hit.total / (1 + hit.crit.chance.value * (hit.crit.multiplier.value - 1));
};

/** What the modules multiply the hit by. */
const gain = (shot: Shot, modules: readonly string[], rest: With = {}) =>
  white(shot, { ...rest, modules }) / white(shot, rest);

describe('the pools the Caustacyst’s wave leaves (its page, ABA-466)', () => {
  const POOL: Shot = { ...CAUSTACYST, id: 'corrosive-pool' };

  it('deal 98 a hit, 8 of them, whatever the combo', () => {
    expect(white(POOL)).toBeCloseTo(98, 6);
    expect(white(POOL, { combo: 40 })).toBeCloseTo(98, 6);
  });

  it.each([
    ['primed-pressure-point', 2.65],
    ['condition-overload', 1],
    ['vex-armor', 1],
    ['arcane-arachne', 1],
    ['vigorous-swap', 1],
  ])('take %s as × %d: melee’s own damage alone', (id, times) => {
    expect(gain(POOL, [id], { statuses: { ignite: 1 } })).toBeCloseTo(times, 9);
  });
});

describe('the shots a heavy attack sends, which melee damage mods miss (their pages, ABA-479)', () => {
  it('are the disk alone, or a disk or wave beside the swing', () => {
    expect(white(AGENDUS)).toBeCloseTo(2880, 6);
    // A third of its damage each, Impact, Puncture and Slash round up to 11 of 32 parts.
    expect(white(GRIGORI)).toBeCloseTo((4080 * 33) / 32, 6);
    expect(white(CAUSTACYST)).toBeCloseTo(225, 6);
    expect(white({ ...GRIGORI, id: 'second-heavy' })).toBeCloseTo(6 * 228, 6);
  });

  it('are × the combo', () => {
    for (const shot of [AGENDUS, GRIGORI, CAUSTACYST])
      expect(white(shot, { combo: 40 }) / white(shot)).toBeCloseTo(3, 9);
  });

  it.each([
    'primed-pressure-point',
    'spoiled-strike',
    'killing-blow',
    'arcane-fury',
    'steel-charge',
  ])('%s raises the swing, and leaves them as they are', (id) => {
    expect(gain({ ...GRIGORI, id: 'second-heavy' }, [id])).toBeGreaterThan(1.5);
    for (const shot of [AGENDUS, GRIGORI, CAUSTACYST]) expect(gain(shot, [id])).toBeCloseTo(1, 9);
  });

  it.each([
    ['vex-armor', 3.75, 3.75],
    ['arcane-arachne', 2.5, 1],
    ['vigorous-swap', 2.65, 1],
    ['holster-amp', 1.6, 1],
  ])('the universal %s multiplies them by %d, and the swing by %d', (id, sent, swung) => {
    for (const shot of [AGENDUS, GRIGORI, CAUSTACYST])
      expect(gain(shot, [id])).toBeCloseTo(sent, 9);
    expect(gain({ ...GRIGORI, id: 'second-heavy' }, [id])).toBeCloseTo(swung, 9);
  });

  it('take elemental mods as any attack does', () => {
    // +90% Heat with its Electricity is Radiation: 1.9 of its damage, in 32nds.
    expect(gain(AGENDUS, ['molten-impact'])).toBeCloseTo(61 / 32, 9);
  });

  it('take Condition Overload times universal bonuses: the Agendus’s a fifth of it', () => {
    const statuses = { knockback: 1 };
    const bonus =
      gain({ ...GRIGORI, id: 'second-heavy' }, ['condition-overload'], { statuses }) - 1;
    expect(bonus).toBeGreaterThan(0.5);
    const both = ['condition-overload', 'vex-armor'];
    expect(gain(GRIGORI, both, { statuses })).toBeCloseTo(3.75 * (1 + bonus), 9);
    expect(gain(AGENDUS, both, { statuses })).toBeCloseTo(3.75 * (1 + 0.2 * bonus), 9);
    expect(gain(CAUSTACYST, both, { statuses })).toBeCloseTo(3.75 + bonus, 9);
  });
});
