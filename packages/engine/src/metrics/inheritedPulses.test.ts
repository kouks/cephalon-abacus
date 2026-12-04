import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import type { DotStack } from '@abacus/data/schema/scenario';

import { add, mod } from '@/testing/build';
import { attackOf, measureBuild } from '@/testing/metrics';

/** 100 Impact a hit, at the neutral dummy, whose Heat stacks the scenario puts there. */
const PLAIN = attackOf('normal', { damage: { impact: 100 }, critChance: 0 });
const HELLFIRE = mod('hellfire', [add('damage.element.heat', 0.9)]);

/** The scenario's own build has Hellfire; the other build is the same rifle without it. */
const OWN = { moduleId: 'hellfire' };
const OTHER: NonNullable<DotStack['build']> = {
  weaponId: 'test-rifle',
  modules: [],
  conditionals: { all: 'off', overrides: [] },
  elementOrder: [],
};

const heat = (build?: DotStack['build']): DotStack =>
  build === undefined
    ? { status: 'ignite', tier: 0, count: 1 }
    : { status: 'ignite', tier: 0, count: 1, build };

const pulseOf = (dots: readonly DotStack[], pulseTakesFirstBonuses = true) => {
  const neutral = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [], dots };
  const result = measureBuild({
    attacks: [PLAIN],
    modules: [HELLFIRE],
    build: { modules: [OWN] },
    scenario: { enemy: neutral },
    assumptions: { pulseTakesFirstBonuses },
  });
  const hit = must(result.byAttack[0]?.shots[0]?.shot.hits[0], 'A hit');
  return must(hit.pulses[0], 'A pulse').damage;
};

describe('a pulse of Heat stacks from two builds (the wiki’s Heat inherit, T-13)', () => {
  it('ticks with the first stack’s Heat bonus: (100 + 100 + 1) × 0.5 × 1.9 with Hellfire first', () => {
    expect(pulseOf([heat(), heat(OTHER)])).toBeCloseTo(201 * 0.5 * 1.9, 3);
  });

  it('and with none when the build without it is first: (100 + 100 + 1) × 0.5', () => {
    expect(pulseOf([heat(OTHER), heat()])).toBeCloseTo(201 * 0.5, 3);
  });

  it('gives each stack its own bonus without pulseTakesFirstBonuses: (100 + 190 + 1) × 0.5', () => {
    expect(pulseOf([heat(OTHER), heat()], false)).toBeCloseTo(291 * 0.5, 3);
  });
});
