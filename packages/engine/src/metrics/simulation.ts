import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Assumptions } from '@/assumptions';
import { makeLoadout } from '@/build/loadout';
import type { Roller } from '@/resolve/roller';
import { drawingRoller, EXPECTED_ROLLER } from '@/resolve/roller';
import { seededDraws, seedsFrom } from '@/resolve/seeded';
import { fightUntil } from '@/timeline/fight';

import type { BuildMetrics } from './buildMetrics';
import { buildMetrics } from './buildMetrics';
import type { Body } from './fightBody';
import { bodyOf, runOf } from './fightBody';
import { setupOf } from './fightSetup';
import type { Spread } from './spread';
import { spreadOf } from './spread';
import type { Summary } from './summary';
import { summaryOf } from './summary';
import type { Tally } from './tally';
import { tallyOf } from './tally';
import type { Timeline } from './timeline';
import { timelineOf } from './timeline';

/** A fight over time against one enemy (BIBLE §9). */
export type Simulation = Pick<BuildMetrics, 'attackId' | 'layer' | 'enemy' | 'warnings'> &
  Body & {
    /** What changed over the fight: stacks, layers and events (ABA-184). */
    readonly timeline: Timeline;
    /** In Monte Carlo, how every run came out; the rest of the result is the first run. */
    readonly spread?: Spread;
    /** What dealt the damage, the crit tiers and what was up: in Monte Carlo, every run's together. */
    readonly summary: Summary;
  };

/** Told how many of a Monte Carlo fight's runs are done, of how many, after each. */
export type Progress = (done: number, total: number) => void;

export type SimulationOptions = {
  readonly assumptions?: Partial<Assumptions> | undefined;
  readonly onProgress?: Progress | undefined;
};

/** Without a seed or a number of runs, Monte Carlo fights this many times from this seed. */
export const DEFAULT_RUNS = 200;
export const DEFAULT_SEED = 1;

type Fighting = (
  roller: Roller,
  isShown: boolean,
) => {
  readonly body: Body;
  readonly tally: Tally;
  readonly timeline?: Timeline;
};

/** The fight shown, with every run's sums. */
const shownOf = (fight: ReturnType<Fighting>, tallies: readonly Tally[]) => ({
  ...fight.body,
  timeline: must(fight.timeline, 'The fight shown has its timeline'),
  summary: summaryOf(tallies),
});

/** In Monte Carlo, every run, the first shown, and their spread; or the one run named, in full. */
const drawn = (scenario: Scenario, fightWith: Fighting, onProgress: Progress | undefined) => {
  const { seed = DEFAULT_SEED, runs = DEFAULT_RUNS, run } = scenario;
  const seeds = seedsFrom(seed, runs);
  if (run !== undefined) {
    const named = must(seeds[run], `No run ${String(run)} of ${String(runs)}`);
    const fight = fightWith(drawingRoller(seededDraws(named)), true);
    return shownOf(fight, [fight.tally]);
  }
  const fights = seeds.map((each, index) => {
    const fight = fightWith(drawingRoller(seededDraws(each)), index === 0);
    onProgress?.(index + 1, runs);
    return fight;
  });
  const first = must(fights[0], 'A Monte Carlo fight runs at least once');
  const spread = spreadOf(
    fights.map(({ body }) => runOf(body)),
    { seed },
  );
  return {
    ...shownOf(
      first,
      fights.map(({ tally }) => tally),
    ),
    spread,
  };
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
  const { attackId, layer, enemy, warnings } = buildMetrics(scenario, library, assumptions);
  const head = { attackId, layer, ...(enemy === undefined ? {} : { enemy }), warnings };
  const loadout = makeLoadout(scenario, library, assumptions);
  const tracing = { duration: scenario.duration, isFull: scenario.run !== undefined };
  const fightWith: Fighting = (roller, isShown) => {
    const setup = setupOf(scenario, { loadout, attackId, roller });
    const fought = fightUntil(setup, scenario.duration);
    const body = bodyOf(fought, tracing);
    const of = { lasted: body.lasted, conditionals: setup.switching?.conditionals ?? [] };
    const timeline = isShown ? { timeline: timelineOf(fought, of) } : {};
    return { body, tally: tallyOf(fought, of), ...timeline };
  };
  if (scenario.mode === 'montecarlo') return { ...head, ...drawn(scenario, fightWith, onProgress) };
  const fight = fightWith(EXPECTED_ROLLER, true);
  return { ...head, ...shownOf(fight, [fight.tally]) };
};
