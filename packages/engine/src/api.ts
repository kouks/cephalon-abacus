import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import {
  ASSUMPTIONS as ALL_ASSUMPTIONS,
  type AssumptionName,
  type Assumptions,
  NAMES,
  watched,
} from '@/assumptions';
import type { BuildMetrics } from '@/metrics/buildMetrics';
import { comboMultiplier } from '@/build/combo';
import { sniperMultiplier } from '@/build/sniperCombo';
import { groupLayout as layoutShown } from '@/group/groupLayout';
import { countsOf } from '@/group/kinds';
import { buildMetrics } from '@/metrics/buildMetrics';
import type { Range, RunsPart } from '@/metrics/runs';
import {
  GROUP_RUNS as GROUP,
  DEFAULT_RUNS as RUNS,
  mergedRuns,
  runsOf as runsFor,
} from '@/metrics/runs';
import type { Simulation, SimulationOptions } from '@/metrics/simulation';
import { expectedTotals, simulation, simulationRuns } from '@/metrics/simulation';
import type { Totals } from '@/metrics/fightBody';

export type { Assumption, AssumptionName, Assumptions } from '@/assumptions';
export type { Contribution, Warning } from '@/build/types';
export type { StatStep, StepPart } from '@/build/steps';
export type { EnemyStat, EnemyStats, ScalingTerm } from '@/enemy/scaleEnemy';
export type { AttackMetrics } from '@/metrics/attackMetrics';
export type { BurstFactor } from '@/metrics/burstFactors';
export type { Dealt, LayersLeft } from '@/resolve/applyHit';
export type { TierDealt } from '@/resolve/dealtOnLayers';
export type { HitResult } from '@/resolve/resolveHit';
export type { Series } from '@/timeline/series';
export type { PulseResult } from '@/resolve/dot/pulsesOf';
export type { DotTrace, Factor, HitTrace, TickStack, TickTrace } from '@/trace/hitTrace';

/** Every rule the wiki doesn't settle that the engine reads: its words, its test, and if it's settled. */
export const ASSUMPTIONS = ALL_ASSUMPTIONS;

/** Goes up when a Scenario or a Result changes in a way that breaks what reads or writes it. */
export const API_VERSION = 5;

/** The assumptions the engine read to work it out, in the list's order (ABA-287). */
type Assumed = { readonly assumed: readonly AssumptionName[] };

/** Plain data: it can be cloned to and from a Worker. */
export type Result = BuildMetrics & Assumed & { readonly apiVersion: typeof API_VERSION };

type Options = { readonly assumptions?: Partial<Assumptions> };

/** What a build does on average, in closed form (BIBLE §9). Throws if there is no such weapon or enemy. */
export const evaluate = (
  scenario: Scenario,
  library: Library,
  { assumptions = {} }: Options = {},
): Result => {
  const { all, read } = watched(assumptions);
  return { apiVersion: API_VERSION, ...buildMetrics(scenario, library, all), assumed: read() };
};

/** A fight over time, from the same Scenario. Plain data, as Result is. */
export type SimulationResult = Simulation & Assumed & { readonly apiVersion: typeof API_VERSION };

/** The multiplier a melee combo of so many hits gives, up to `most` (BIBLE §12), for display. */
export const comboMultiplierAt = (hits: number, most?: number): number =>
  comboMultiplier(hits, most);

/** The multiplier a sniper combo of so many hits gives, while aiming (BIBLE §4), for display. */
export const sniperMultiplierAt = (hits: number, minHits: number): number =>
  sniperMultiplier(hits, minHits);

/** A group before it fights, for display (BIBLE §18): its layout and first target, and a roster's counts. */
export const groupLayout = layoutShown;
export const groupCounts = countsOf;

export type { GroupLayout } from '@/group/groupLayout';
export type { Progress } from '@/metrics/runs';
export type { DamageSteps } from '@/metrics/dealt';
export type { Earned, StackLife } from '@/metrics/stackLives';
export type { FightEvent } from '@/metrics/fightEvents';
export type { Step, Timeline } from '@/metrics/timeline';
export type { GroupEnemy, GroupKind, GroupTimeline } from '@/metrics/groupTimeline';
export type { Blow } from '@/timeline/groupRecord';
export type { Run, Spread } from '@/metrics/spread';
export type { DamageSource, GroupSummary, Summary, UpThing } from '@/metrics/summary';

/**
 * A fight over time against one enemy, or the scenario's group, until all die or the scenario's
 * duration is up (BIBLE §9, §18).
 * In Monte Carlo, `onProgress` hears after each run. Throws if there is no such weapon or enemy.
 */
export const simulate = (
  scenario: Scenario,
  library: Library,
  { assumptions = {}, onProgress }: SimulationOptions = {},
): SimulationResult => {
  const { all, read } = watched(assumptions);
  const fought = simulation(scenario, library, { assumptions: all, onProgress });
  return { apiVersion: API_VERSION, ...fought, assumed: read() };
};

export type { Totals } from '@/metrics/fightBody';

/**
 * What an expected-value fight deals and how long it lasts, whatever the scenario's mode: `simulate`'s
 * direct, DoT, lasted and time to kill, without the timeline, summary or traces, in a share of the
 * time. Gains fight the build once for each module (ABA-517). Throws as `simulate` does.
 */
export const fightDps = (
  scenario: Scenario,
  library: Library,
  { assumptions = {} }: Options = {},
): Totals => expectedTotals(scenario, library, { assumptions });

/** How many times Monte Carlo fights when the scenario doesn't say: fewer against a group (ABA-575). */
export const DEFAULT_RUNS = RUNS;

/** How many times Monte Carlo fights a group when the scenario doesn't say (ABA-575). */
export const GROUP_RUNS = GROUP;

/** The runs a Monte Carlo fight takes: the scenario's, or the default for one enemy or a group. */
export const runsOf = (scenario: Pick<Scenario, 'runs' | 'group'>) => runsFor(scenario);

/** A range of a Monte Carlo fight's runs, which `mergeRuns` puts together (ABA-324). Plain data, as Result is. */
export type RunsResult = RunsPart & Assumed;

/**
 * The Monte Carlo runs from `from` up to `to` of the scenario's, each as `simulate` fights it, so a
 * fight can be split across Workers. `onProgress` hears after each, of the range's.
 */
export const simulateRuns = (
  scenario: Scenario,
  library: Library,
  { assumptions = {}, ...range }: Options & Range,
): RunsResult => {
  const { all, read } = watched(assumptions);
  return { ...simulationRuns(scenario, library, { assumptions: all, ...range }), assumed: read() };
};

/** The whole fight from ranges that cover its runs, in any order: what `simulate` gives of it. */
export const mergeRuns = (parts: readonly RunsResult[]): SimulationResult => ({
  apiVersion: API_VERSION,
  ...mergedRuns(parts),
  assumed: NAMES.filter((name) => parts.some(({ assumed }) => assumed.includes(name))),
});
