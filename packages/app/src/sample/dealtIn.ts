import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import type { Range } from '@/graphs/time';

import type { Foe } from './foes';

type Hit = SimulationResult['trace'][number];
type Tick = SimulationResult['ticks'][number];

/** A line of what a window dealt: its damage, its hits (shares of one in expected value), its most. */
export type Line = {
  readonly id: string;
  readonly label: string;
  /** A swatch, where the label has no mark of its own. */
  readonly color?: string;
  readonly amount: number;
  readonly hits?: number;
  readonly most?: number;
  readonly crit?: number;
  readonly uptime?: number;
  /** How many of a group's enemies it reached. */
  readonly enemies?: number;
  /** The enemy of a group it is, marked by its role. */
  readonly foe?: Pick<Foe, 'role' | 'isHollow'>;
  readonly children?: readonly Line[];
};

/** The window's hits and ticks: those of the steps that start in it, as its damage counts them. */
export type Dealt = {
  readonly fight: SimulationResult;
  readonly library: Library;
  readonly range: Range;
  readonly hits: readonly Hit[];
  readonly ticks: readonly Tick[];
};

const EPSILON = 1e-9;

export const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** The end of the step a moment is in: a window to there has what the moment dealt. */
export const stepEnd = (t: number, { lasted, timeline }: SimulationResult) => {
  const { step } = timeline.dealt;
  return Math.min((Math.floor(t / step + EPSILON) + 1) * step, lasted);
};

/** Whether a moment's step starts in the range; one at the run's very end is in its last step, as the engine has it. */
export const inSteps = (
  t: number,
  { from, until }: Range,
  { lasted, timeline }: SimulationResult,
) => {
  const { step } = timeline.dealt;
  const start = Math.floor(Math.min(t, lasted - step / 2) / step + EPSILON) * step;
  return start >= from - EPSILON && start < until - EPSILON;
};

export const dealtIn = (fight: SimulationResult, library: Library, window?: Range): Dealt => {
  const range = window ?? { from: 0, until: fight.lasted };
  return {
    fight,
    library,
    range,
    hits: fight.trace.filter(({ t }) => inSteps(t, range, fight)),
    ticks: fight.ticks.filter(({ t }) => inSteps(t, range, fight)),
  };
};
