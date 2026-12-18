import { invariant, must } from '@abacus/data/assert';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Roller } from '@/resolve/roller';
import { drawingRoller } from '@/resolve/roller';
import { seededDraws, seedsFrom } from '@/resolve/seeded';

import type { BuildMetrics } from './buildMetrics';
import type { Body } from './fightBody';
import { runOf } from './fightBody';
import type { Run, Spread } from './spread';
import { spreadOf } from './spread';
import type { Summary } from './summary';
import { summaryOf } from './summary';
import type { Tally } from './tally';
import type { Timeline } from './timeline';

/** Without a seed or a number of runs, Monte Carlo fights this many times from this seed. */
export const DEFAULT_RUNS = 200;
export const DEFAULT_SEED = 1;

/**
 * A group fight's runs where the scenario doesn't say: a tenth, as a run against 40 enemies took 4
 * to 21 times one against an enemy that lasts the fight, 9 times as a rule (ABA-575, BIBLE §18).
 */
export const GROUP_RUNS = 20;

/** The runs a Monte Carlo fight takes: the scenario's, or the default for one enemy or a group. */
export const runsOf = ({ runs, group }: Pick<Scenario, 'runs' | 'group'>) =>
  runs ?? (group === undefined ? DEFAULT_RUNS : GROUP_RUNS);

/** Told how many of a Monte Carlo fight's runs are done, of how many, after each. */
export type Progress = (done: number, total: number) => void;

/** One fight: its body and sums, and what changed over it where it is the one shown. */
export type Fighting = (
  roller: Roller,
  isShown: boolean,
) => {
  readonly body: Body;
  readonly tally: Tally;
  readonly timeline?: Timeline;
};

/** What a fight is of: its attack, the layer it meets, its enemy and its warnings, in every run. */
export type Head = Pick<BuildMetrics, 'attackId' | 'layer' | 'enemy' | 'warnings'>;

/** The fight shown, in full: what changed over it too (ABA-184). */
export type Shown = Head & Body & { readonly timeline: Timeline };

/**
 * A Monte Carlo fight's runs from `from` (ABA-324): each as the spread counts it, with its sums,
 * and the first run of all shown, where the range holds it. It can be cloned to and from a Worker.
 */
export type RunsPart = {
  readonly seed: number;
  readonly from: number;
  readonly runs: readonly Run[];
  readonly tallies: readonly Tally[];
  readonly shown?: Shown;
};

export type Range = {
  readonly from: number;
  readonly to: number;
  readonly onProgress?: Progress | undefined;
};

type Fighter = { readonly head: Head; readonly fightWith: Fighting };

/** The runs from `from` up to `to`, each from its own seed of the scenario's, as the whole fight has it. */
export const runsIn = (
  scenario: Scenario,
  { head, fightWith }: Fighter,
  range: Range,
): RunsPart => {
  const { seed = DEFAULT_SEED } = scenario;
  const runs = runsOf(scenario);
  const { from, to, onProgress } = range;
  invariant(0 <= from && from < to && to <= runs, `No runs ${String(from)} to ${String(to)}`);
  const fights = seedsFrom(seed, runs)
    .slice(from, to)
    .map((each, index) => {
      const fight = fightWith(drawingRoller(seededDraws(each)), from + index === 0);
      onProgress?.(index + 1, to - from);
      return fight;
    });
  const first = fights[0];
  const timeline = first?.timeline;
  return {
    seed,
    from,
    runs: fights.map(({ body }) => runOf(body)),
    tallies: fights.map(({ tally }) => tally),
    ...(first && timeline ? { shown: { ...head, ...first.body, timeline } } : {}),
  };
};

/** The whole fight from parts that cover its runs, in any order: the first shown, and every run's spread and sums. */
export const mergedRuns = (
  parts: readonly RunsPart[],
): Shown & { readonly spread: Spread; readonly summary: Summary } => {
  const ordered = [...parts].sort((one, other) => one.from - other.from);
  ordered.reduce((next, { from, runs }) => {
    invariant(from === next, `The parts' runs from ${String(next)} don't follow on`);
    return from + runs.length;
  }, 0);
  const first = must(ordered[0], 'A fight has a part');
  return {
    ...must(first.shown, 'The first part shows its first run'),
    spread: spreadOf(
      ordered.flatMap(({ runs }) => runs),
      { seed: first.seed },
    ),
    summary: summaryOf(ordered.flatMap(({ tallies }) => tallies)),
  };
};
