/** Where a time sits across a plot, as a share of its width: 0 at the fight's start, 1 at its end. */
const shareOf = (t: number, end: number) => Math.min(Math.max(t / end, 0), 1);

/** A time's place across the plot, as a CSS length. */
export const leftOf = (t: number, end: number) => `${(shareOf(t, end) * 100).toFixed(4)}%`;

/** How wide a stretch of time is across the plot, as a CSS length. */
export const widthOf = (from: number, until: number, end: number) =>
  `${((shareOf(until, end) - shareOf(from, end)) * 100).toFixed(4)}%`;

/** A value's height up the plot, as a CSS length: none at 0, all of it at the most. */
export const heightOf = (value: number, most: number) =>
  `${(most > 0 ? Math.min(Math.max(value / most, 0), 1) * 100 : 0).toFixed(4)}%`;

/** `count` even steps from the start to the end, both included: the axis's ticks. */
export const ticksOf = (end: number, count = 6) =>
  Array.from({ length: count + 1 }, (_, index) => (end * index) / count);
