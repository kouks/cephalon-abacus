import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Assumptions } from '@/assumptions';
import { makeLoadout } from '@/build/loadout';
import type { Roller } from '@/resolve/roller';
import { drawingRoller, EXPECTED_ROLLER } from '@/resolve/roller';
import { seededDraws, seedsFrom } from '@/resolve/seeded';
import type { HitTrace, TickTrace } from '@/trace/hitTrace';
import type { Fought } from '@/timeline/fight';
import { fightUntil } from '@/timeline/fight';
import type { Swap } from '@/timeline/fighting';
import type { Series } from '@/timeline/series';
import { damageOf, sampleTraces, seriesOf, tickDamageOf } from '@/timeline/series';

import type { BuildMetrics } from './buildMetrics';
import { buildMetrics } from './buildMetrics';
import { setupOf } from './fightSetup';
import type { Run, Spread } from './spread';
import { spreadOf } from './spread';
import type { Summary } from './summary';
import { summaryOf } from './summary';
import { tallyOf } from './tally';

/** A fight over time against one enemy (BIBLE §9). */
export type Simulation = Pick<BuildMetrics, 'attackId' | 'layer' | 'enemy' | 'warnings'> & {
  /** Seconds until the enemy died. Absent: it lived through the fight. */
  readonly timeToKill?: number;
  /** How long the fight lasted: until the enemy died, or the scenario's duration. */
  readonly lasted: number;
  /** What the hits dealt, all told, as `evaluate` counts a shot. */
  readonly direct: number;
  /** What the procs' ticks dealt, all told, each on the enemy as it was then (BIBLE §8). */
  readonly dot: number;
  readonly series: Series;
  /** Hits of the fight, as many as are kept (MOST_TRACES), evenly spread. */
  readonly trace: readonly HitTrace[];
  /** Its ticks, as many as are kept, evenly spread. */
  readonly ticks: readonly TickTrace[];
  /** When an Incarnon gun swapped to its form, and back (BIBLE §14). Absent: it never did. */
  readonly swaps?: readonly Swap[];
  /** In Monte Carlo, how every run came out; the rest of the result is the first run. */
  readonly spread?: Spread;
  /** What dealt the damage, the crit tiers and what was up: in Monte Carlo, every run's together. */
  readonly summary: Summary;
};

type Body = Omit<Simulation, 'attackId' | 'layer' | 'enemy' | 'warnings' | 'spread' | 'summary'>;

/** What one fight did, until the enemy died or the duration was up. */
const bodyOf = (fought: Fought, duration: number): Body => {
  const { hits, ticks, swaps, diedAt } = fought;
  const lasted = diedAt ?? duration;
  return {
    ...(diedAt === undefined ? {} : { timeToKill: diedAt }),
    lasted,
    direct: hits.reduce((sum, hit) => sum + damageOf(hit), 0),
    dot: ticks.reduce((sum, tick) => sum + tickDamageOf(tick), 0),
    series: seriesOf(fought, lasted),
    trace: sampleTraces(hits.map(({ hit }) => hit.trace)),
    ticks: sampleTraces(ticks),
    ...(swaps.length === 0 ? {} : { swaps }),
  };
};

const runOf = ({ direct, dot, lasted, timeToKill }: Body): Run => ({
  damage: direct + dot,
  lasted,
  ...(timeToKill === undefined ? {} : { timeToKill }),
});

/** Told how many of a Monte Carlo fight's runs are done, of how many, after each. */
export type Progress = (done: number, total: number) => void;

export type SimulationOptions = {
  readonly assumptions?: Partial<Assumptions> | undefined;
  readonly onProgress?: Progress | undefined;
};

/** Without a seed or a number of runs, Monte Carlo fights this many times from this seed. */
export const DEFAULT_RUNS = 200;
export const DEFAULT_SEED = 1;

/**
 * A build's firing mode against the scenario's enemy, from a full magazine until it dies or the
 * scenario's duration is up (BIBLE §9). In expected value, once; in Monte Carlo, as many times as
 * the scenario's runs, each with its own seed, and the result is the first run and the spread.
 */
export const simulation = (
  scenario: Scenario,
  library: Library,
  { assumptions = {}, onProgress }: SimulationOptions = {},
): Simulation => {
  const { attackId, layer, enemy, warnings } = buildMetrics(scenario, library, assumptions);
  const head = { attackId, layer, ...(enemy === undefined ? {} : { enemy }), warnings };
  const loadout = makeLoadout(scenario, library, assumptions);
  const fightWith = (roller: Roller) => {
    const setup = setupOf(scenario, { loadout, attackId, roller });
    const fought = fightUntil(setup, scenario.duration);
    const body = bodyOf(fought, scenario.duration);
    const conditionals = setup.switching?.conditionals ?? [];
    return { body, tally: tallyOf(fought, { lasted: body.lasted, conditionals }) };
  };
  if (scenario.mode === 'expected') {
    const { body, tally } = fightWith(EXPECTED_ROLLER);
    return { ...head, ...body, summary: summaryOf([tally]) };
  }
  const { seed = DEFAULT_SEED, runs = DEFAULT_RUNS } = scenario;
  const fights = seedsFrom(seed, runs).map((each, index) => {
    const fought = fightWith(drawingRoller(seededDraws(each)));
    onProgress?.(index + 1, runs);
    return fought;
  });
  const first = must(fights[0], 'A Monte Carlo fight runs at least once').body;
  const spread = spreadOf(
    fights.map(({ body }) => runOf(body)),
    { seed },
  );
  return { ...head, ...first, spread, summary: summaryOf(fights.map(({ tally }) => tally)) };
};
