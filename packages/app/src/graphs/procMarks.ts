import { formatStat } from '@/format/numbers';

type Proc = { readonly t: number; readonly count: number };

/** A character of a proc's label at the lane's 12px, and the room kept after one. */
const CHAR = 7;
const PAD = 4;

/** A proc mark's count, said where more than one landed. */
export const procTextOf = (count: number) => (count === 1 ? '' : formatStat(count));

/** How wide a mark's "▾" and count are, in pixels. */
const widthOf = (count: number) => (procTextOf(count).length + 1) * CHAR + PAD;

/**
 * Proc marks a lane can read (ABA-473): left to right, a proc closer to the last mark than that
 * mark's label is wide folds into it, its count added, so a burst of procs is one "▾37". A mark
 * stays where its first proc landed. `x` places a moment in percent of the lane, `width` is the
 * lane's in pixels; with none yet (jsdom has none), every proc is a mark of its own.
 */
export const procMarksOf = (
  procs: readonly Proc[],
  { x, width }: { readonly x: (t: number) => number; readonly width: number },
) => {
  const marks: Proc[] = [];
  for (const { t, count } of procs) {
    const last = marks.at(-1);
    const apart = last === undefined ? Infinity : ((x(t) - x(last.t)) / 100) * width;
    if (last !== undefined && width > 0 && apart < widthOf(last.count))
      marks[marks.length - 1] = { t: last.t, count: last.count + count };
    else marks.push({ t, count });
  }
  return marks;
};
