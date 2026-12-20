import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Assumptions } from '@/assumptions';
import { makeLoadout } from '@/build/loadout';
import type { Roller } from '@/resolve/roller';
import { drawingRoller, EXPECTED_ROLLER } from '@/resolve/roller';
import { seededDraws, seedsFrom } from '@/resolve/seeded';
import { type Fought, fightGroup } from '@/timeline/fight';

import { buildMetrics } from './buildMetrics';
import type { Totals } from './fightBody';
import { bodyOf, totalsOf } from './fightBody';
import type { Showing } from './groupEnemies';
import { setupsOf } from './groupSetup';
import { groupTallyOf } from './groupTally';
import { groupTimelineOf } from './groupTimeline';
import { heldIn } from './held';
import type { Fighting, Head, Progress, Range, RunsPart, Shown } from './runs';
import { DEFAULT_SEED, mergedRuns, runsIn, runsOf } from './runs';
import type { Spread } from './spread';
import type { Summary } from './summary';
import { summaryOf } from './summary';
import { tallyOf } from './tally';
import { timelineOf } from './timeline';

/** A fight over time against one enemy (BIBLE §9): what changed over it too (ABA-184). */
export type Simulation = Shown & {
  /** In Monte Carlo, how every run came out; the rest of the result is the first run. */
  readonly spread?: Spread;
  /** What dealt the damage, the crit tiers and what was up: in Monte Carlo, every run's together. */
  readonly summary: Summary;
};

export type SimulationOptions = {
  readonly assumptions?: Partial<Assumptions> | undefined;
  readonly onProgress?: Progress | undefined;
};

/** What changed over the fight shown, and a group's enemies (BIBLE §18). */
const shownOf = (fought: Fought, of: Parameters<typeof timelineOf>[1], showing: Showing) => ({
  ...timelineOf(fought, of),
  ...(fought.group && { group: groupTimelineOf(fought, fought.group, showing) }),
});

/** What every run of the scenario is of, and how to fight one with a roller. */
const fighterOf = (scenario: Scenario, library: Library, assumptions: Partial<Assumptions>) => {
  const { attackId, layer, enemy, warnings } = buildMetrics(scenario, library, assumptions);
  const head: Head = { attackId, layer, ...(enemy === undefined ? {} : { enemy }), warnings };
  const loadout = makeLoadout(scenario, library, assumptions);
  const tracing = { duration: scenario.duration, isFull: scenario.run !== undefined };
  const fightWith: Fighting = (roller, isShown) => {
    const setups = setupsOf(scenario, { loadout, attackId, roller });
    const fought = fightGroup(setups, scenario.duration);
    const body = bodyOf(fought, tracing);
    const [setup] = setups;
    const of = {
      lasted: body.lasted,
      conditionals: setup?.switching?.conditionals ?? [],
      held: heldIn(fought, { loadout, setup }),
    };
    const showing = { lasted: body.lasted, library, scenario, assumptions };
    const timeline = isShown ? { timeline: shownOf(fought, of, showing) } : {};
    const group = fought.group && { group: groupTallyOf(fought.group) };
    return { body, tally: { ...tallyOf(fought, of), ...group }, ...timeline };
  };
  return { head, fightWith };
};

/** One fight alone, in full. */
const alone = ({ head, fightWith }: ReturnType<typeof fighterOf>, roller: Roller): Simulation => {
  const { body, tally, timeline } = fightWith(roller, true);
  const shown = must(timeline, 'The fight shown has its timeline');
  return { ...head, ...body, timeline: shown, summary: summaryOf([tally]) };
};

/** The Monte Carlo run the scenario names, from its own seed. */
const namedRoller = (scenario: Scenario) => {
  const { seed = DEFAULT_SEED, run } = scenario;
  const runs = runsOf(scenario);
  const drawn = must(seedsFrom(seed, runs)[run ?? 0], `No run ${String(run)} of ${String(runs)}`);
  return drawingRoller(seededDraws(drawn));
};

/**
 * A build's firing mode against the scenario's enemy, from a full magazine until it dies or the
 * scenario's duration is up (BIBLE §9). In expected value, once; in Monte Carlo, as many times as
 * the scenario's runs, each with its own seed, and the result is the first run and the spread, or
 * the run the scenario names alone, in full.
 */
export const simulation = (
  scenario: Scenario,
  library: Library,
  { assumptions = {}, onProgress }: SimulationOptions = {},
): Simulation => {
  const fighter = fighterOf(scenario, library, assumptions);
  if (scenario.mode !== 'montecarlo') return alone(fighter, EXPECTED_ROLLER);
  if (scenario.run !== undefined) return alone(fighter, namedRoller(scenario));
  const range = { from: 0, to: runsOf(scenario), onProgress };
  return mergedRuns([runsIn(scenario, fighter, range)]);
};

/** The Monte Carlo runs of a range of the scenario's, as `simulation` fights them (ABA-324). */
export const simulationRuns = (
  scenario: Scenario,
  library: Library,
  { assumptions = {}, ...range }: Omit<SimulationOptions, 'onProgress'> & Range,
): RunsPart => runsIn(scenario, fighterOf(scenario, library, assumptions), range);

/**
 * An expected-value fight's totals alone, whatever the scenario's mode: `simulation`'s, without the
 * timeline, summary or traces, which take a share of its time. What gains need (ABA-517).
 */
export const expectedTotals = (
  scenario: Scenario,
  library: Library,
  { assumptions = {} }: Pick<SimulationOptions, 'assumptions'> = {},
): Totals => {
  const { attackId } = buildMetrics(scenario, library, assumptions);
  const loadout = makeLoadout(scenario, library, assumptions);
  const setups = setupsOf(scenario, { loadout, attackId, roller: EXPECTED_ROLLER });
  return totalsOf(fightGroup(setups, scenario.duration), scenario.duration);
};
