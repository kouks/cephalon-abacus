/** Where a time sits across a plot, as a share of its width: 0 at the fight's start, 1 at its end. */
const shareOf = (t: number, end: number) => Math.min(Math.max(t / end, 0), 1);

/** A time's place across the plot, as a CSS length. */
export const leftOf = (t: number, end: number) => `${(shareOf(t, end) * 100).toFixed(4)}%`;

/** How wide a stretch of time is across the plot, as a CSS length. */
export const widthOf = (from: number, until: number, end: number) =>
  `${((shareOf(until, end) - shareOf(from, end)) * 100).toFixed(4)}%`;

/** What a plot shows: the run from its start, or a window of it from `start`, to `end`, in seconds. */
export type Shown = { readonly start?: number; readonly end: number };

/** A time's place across a plot that shows from `start` to `end`, as a CSS length. */
export const placeIn = (t: number, { start = 0, end }: Shown) => leftOf(t - start, end - start);

/** How wide a stretch is across a plot that shows from `start` to `end`, as a CSS length. */
export const widthIn = (from: number, until: number, { start = 0, end }: Shown) =>
  widthOf(from - start, until - start, end - start);

/** Whether a moment, or a stretch to `until`, falls in what a plot shows. */
export const isIn = (t: number, until: number | undefined, { start = 0, end }: Shown) =>
  (until ?? t) >= start && t <= end;

/** A value's height up the plot, as a CSS length: none at 0, all of it at the most. */
export const heightOf = (value: number, most: number) =>
  `${(most > 0 ? Math.min(Math.max(value / most, 0), 1) * 100 : 0).toFixed(4)}%`;

/** `count` even steps from the start to the end, both included: the axis's ticks. */
export const ticksOf = (end: number, count = 6) =>
  Array.from({ length: count + 1 }, (_, index) => (end * index) / count);

/** Where a pointer is across the element it's on, from 0 at its left edge to 1 at its right. */
export const shareAcross = ({
  clientX,
  currentTarget,
}: {
  readonly clientX: number;
  readonly currentTarget: Element;
}) => {
  const { left, width } = currentTarget.getBoundingClientRect();
  return width > 0 ? Math.min(Math.max((clientX - left) / width, 0), 1) : 0;
};

/** A stretch of the fight a player picked, in seconds. */
export type Range = { readonly from: number; readonly until: number };
