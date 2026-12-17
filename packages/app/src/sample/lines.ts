import type { SimulationResult, Step } from '@abacus/engine';

import { theme } from '@/theme/Theme.css';

import { SERIES, type SeriesId } from './layout';

type Hit = SimulationResult['trace'][number];

/** What each line reads of a hit, where the run's state doesn't step it. */
const READS = {
  armor: (hit: Hit) => hit.armor,
  // A gun's gauge as a share of full: filling, full at the swap, then the form's rounds (ABA-478).
  gauge: ({ incarnon }: Hit) =>
    incarnon?.full === undefined ? undefined : incarnon.charge / incarnon.full,
} as const;

type Timed = 'combo' | 'tennokai' | 'magazine';

type LineId = 'health' | 'shield' | 'overguard' | Timed | keyof typeof READS;

const COLORS: Record<LineId, string> = {
  health: theme.color.feedback.danger,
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

const isTimed = (id: LineId): id is Timed =>
  id === 'combo' || id === 'tennokai' || id === 'magazine';

/**
 * A layer's, the combo counter's, Tennokai's and the magazine's steps, as the run's timeline has
 * them (ABA-375, ABA-430, ABA-549); else what its hits carry.
 */
const pointsOf = (fight: SimulationResult, id: LineId): readonly Step[] => {
  if (isTimed(id)) return fight.timeline[id] ?? [];
  return id === 'health' || id === 'shield' || id === 'overguard'
    ? fight.timeline.layers[id]
    : tracedOf(fight, READS[id]);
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
    const points = pointsOf(fight, id);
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
