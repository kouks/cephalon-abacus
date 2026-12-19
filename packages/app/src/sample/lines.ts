import type { SimulationResult, Step } from '@abacus/engine';

import { theme } from '@/theme/Theme.css';

import { SERIES, type SeriesId } from './layout';

type Hit = SimulationResult['trace'][number];

type LineId = {
  [Id in SeriesId]: (typeof SERIES)[Id]['kind'] extends 'line' ? Id : never;
}[SeriesId];

const COLORS: Record<LineId, string> = {
  health: theme.color.feedback.danger,
  group: theme.color.feedback.danger,
  target: theme.color.feedback.danger,
  alive: theme.color.text.secondary,
  shield: theme.color.accent.base,
  overguard: theme.color.status['tesla-chain'],
  armor: theme.color.feedback.warning,
  gauge: theme.color.accent.text,
  magazine: theme.color.feedback.success,
  combo: theme.color.text.secondary,
  tennokai: theme.color.accent.base,
};

const isLine = (id: SeriesId): id is LineId => SERIES[id].kind === 'line';

/** A value the run's hits carry, at each hit that changed it. */
export const tracedOf = ({ trace }: SimulationResult, read: (hit: Hit) => number | undefined) =>
  trace.flatMap((hit, index) => {
    const value = read(hit);
    const before = trace[index - 1];
    return value === undefined || (before !== undefined && read(before) === value)
      ? []
      : [{ t: hit.t, value }];
  });

/** A gun's gauge as a share of full: filling, full at the swap, then the form's rounds (ABA-478). */
const gaugeOf = ({ incarnon }: Hit) =>
  incarnon?.full === undefined ? undefined : incarnon.charge / incarnon.full;

/**
 * Each line's steps, as the run's timeline has them (ABA-375, ABA-430, ABA-549), or what its hits
 * carry. In a group its layers are its target's (ABA-600).
 */
const POINTS: Record<LineId, (fight: SimulationResult) => readonly Step[] | undefined> = {
  health: ({ timeline }) => timeline.layers.health,
  target: ({ timeline }) => timeline.layers.health,
  shield: ({ timeline }) => timeline.layers.shield,
  overguard: ({ timeline }) => timeline.layers.overguard,
  group: ({ timeline }) => timeline.group?.left,
  alive: ({ timeline }) => timeline.group?.alive,
  combo: ({ timeline }) => timeline.combo,
  tennokai: ({ timeline }) => timeline.tennokai,
  magazine: ({ timeline }) => timeline.magazine,
  // A group's hits land on enemies each with an armor of its own, and don't say which.
  armor: (fight) =>
    fight.timeline.group === undefined ? tracedOf(fight, ({ armor }) => armor) : undefined,
  gauge: (fight) => tracedOf(fight, gaugeOf),
};

/** A line of a graph: its points, the value at the top of its plot, and how it looks. */
export type Line = {
  readonly id: LineId;
  readonly label: string;
  readonly points: readonly Step[];
  readonly most: number;
  readonly color: string;
  readonly isDashed: boolean;
};

/** The graph's lines, each to its own scale, every other one dashed. */
export const linesOf = (fight: SimulationResult, series: readonly SeriesId[]): readonly Line[] =>
  series.filter(isLine).flatMap((id, index) => {
    const points = POINTS[id](fight) ?? [];
    const top = Math.max(0, ...points.map(({ value }) => value));
    if (top <= 0) return [];
    // The gauge's top is full, however far it got.
    const most = id === 'gauge' ? 1 : top;
    const { label } = SERIES[id];
    return [{ id, label, points, most, color: COLORS[id], isDashed: index % 2 === 1 }];
  });

/** The value a line has at a moment: its last point at or before it. */
export const valueAt = (points: readonly Step[], t: number) =>
  points.findLast((point) => point.t <= t)?.value ?? points[0]?.value ?? 0;

/** Stacks at a moment: none before the first. */
export const stacksAt = (steps: readonly Step[], t: number) =>
  steps.findLast((step) => step.t <= t + 1e-9)?.value ?? 0;
