import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

type Setup = {
  readonly weaponId?: string;
  readonly modules?: readonly string[];
  readonly abilityStrength?: number;
  /** The rounds that hit before the fight, its switch by hand. Absent: as the build sets it. */
  readonly rounds?: number;
};

/** A weapon of Mesa's on the body of a neutral dummy, every switch on, for 8 s in expected value. */
const scenarioOf = ({ weaponId = 'regulators-prime', modules = [], ...setup }: Setup = {}) => {
  const { abilityStrength = 1, rounds } = setup;
  const overrides =
    rounds === undefined
      ? []
      : [{ sourceId: weaponId, trigger: 'onHit', state: { stacks: rounds } }];
  return scenarioSchema.parse({
    ...scenario,
    build: {
      ...scenario.build,
      weaponId,
      modules: modules.map((moduleId) => ({ moduleId })),
      conditionals: { all: 'on', overrides },
      abilityStrength,
    },
    enemy: { ...scenario.enemy, id: 'neutral-dummy', level: 1 },
    aim: { head: 0, body: 1 },
    duration: 8,
    mode: 'expected',
  });
};

/** Each round of a fight: when it hits, and its base damage, of 50. */
const roundsOf = (setup?: Setup) =>
  simulate(scenarioOf(setup), library).trace.map(({ t, factors }) => ({
    t,
    base: must(
      factors.find(({ name }) => name === 'base'),
      'A base factor',
    ).value,
  }));

const ids = ['regulators', 'regulators-prime'];

describe("Peacemaker's ramp-up (its page and the Regulators', ABA-636)", () => {
  it('deals 782.8 on the 8th burst with Intensify, Hornet Strike and Convulsion', () => {
    const modules = ['hornet-strike', 'convulsion'];
    const build = scenarioOf({ modules, abilityStrength: 1.3, rounds: 14 });
    const { composition } = must(buildMetrics(build, library).byAttack[0], 'An attack');
    expect(composition.damage.value).toBeCloseTo(782.8, 1);
  });

  it.each(ids)(
    'climbs a step each burst of 2 rounds, to its most from the 20th: %s',
    (weaponId) => {
      const bonuses = roundsOf({ weaponId }).map(({ base }) => base / 125 - 1);
      const burst = (nth: number) => bonuses.slice(2 * nth - 2, 2 * nth);
      for (const [nth, bonus] of [
        [1, 0.075],
        [2, 0.15],
        [19, 1.425],
        [20, 1.5],
        [21, 1.5],
        [30, 1.5],
      ] as const) {
        expect(burst(nth), `burst ${String(nth)}`).toHaveLength(2);
        for (const round of burst(nth)) expect(round).toBeCloseTo(bonus, 9);
      }
    },
  );

  it('climbs from about a quarter of 14.8 rounds a second to all of it after 20 bursts', () => {
    const rounds = roundsOf();
    const rateAt = (nth: number) =>
      1 / (must(rounds[nth + 1], 'The next').t - must(rounds[nth], 'A round').t);
    // Each round adds its share before the wait for the next.
    expect(rateAt(0)).toBeCloseTo(14.8 * (0.25 + 0.75 / 40), 6);
    expect(rateAt(19)).toBeCloseTo(14.8 * 0.625, 6);
    expect(rateAt(39)).toBeCloseTo(14.8, 6);
    expect(rateAt(60)).toBeCloseTo(14.8, 6);
  });

  it('starts as ramped up as the build says', () => {
    const firstAt = (rounds: number) => must(roundsOf({ rounds })[0], 'A round').base;
    expect(firstAt(18)).toBeCloseTo(125 * 1.75, 9);
    expect(firstAt(38)).toBeCloseTo(125 * 2.5, 9);
  });
});
