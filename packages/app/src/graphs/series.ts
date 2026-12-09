/** A bar: a stretch of the fight, and what it dealt in parts stacked from the bottom. */
export type Bar = {
  readonly id: string;
  readonly t: number;
  readonly until: number;
  /** What a screen reader hears: "Shot 4 at 1.33 s, 2,140 damage". */
  readonly label: string;
  readonly segments: readonly {
    readonly key: string;
    readonly value: number;
    /** A theme colour: `theme.color.crit.yellow`. */
    readonly color: string;
    /** Hatched, so DoT stands apart from direct hits by more than colour. */
    readonly isHatched?: boolean;
  }[];
};

/** The bar that starts nearest a moment. */
export const nearestBar = (bars: readonly Bar[], t: number) =>
  bars.reduce<Bar | undefined>(
    (nearest, bar) =>
      nearest === undefined || Math.abs(bar.t - t) < Math.abs(nearest.t - t) ? bar : nearest,
    undefined,
  );

/** The bar over a moment of the fight, or the nearest one where none is. */
export const barAt = (bars: readonly Bar[], t: number) =>
  bars.find((bar) => bar.t <= t && t < bar.until) ?? nearestBar(bars, t);

/** A slider's values land on a step, a hair off a bar's start. */
const EPSILON = 1e-6;

/**
 * The bar a slider moved to, from the one it was on: the first to start at or past where it went,
 * or going back the last to start at or before, so it steps over a gap where a bar is left out.
 */
export const barToward = (bars: readonly Bar[], from: number, t: number) =>
  t >= from
    ? (bars.find((bar) => bar.t >= t - EPSILON) ?? bars.at(-1))
    : (bars.findLast((bar) => bar.t <= t + EPSILON) ?? bars[0]);

/** A part of a whole: damage from a source, or of a type. */
export type Share = {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  /** A theme colour. */
  readonly color: string;
  /** Hatched, as DoT is in the bars. */
  readonly isHatched?: boolean;
};
