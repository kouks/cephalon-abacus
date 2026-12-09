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
