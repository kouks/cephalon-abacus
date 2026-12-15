import { describe, expect, it } from 'vitest';

import { procMarksOf } from './procMarks';

/** A lane 1000px wide over 100 s: a second is 10px. */
const lane = { x: (t: number) => t, width: 1000 };
const procs = (...times: readonly number[]) => times.map((t) => ({ t, count: 1 }));

describe('proc marks (ABA-473)', () => {
  it('fold a proc closer than the last mark’s label into it, its count added', () => {
    expect(procMarksOf(procs(10, 10.5), lane)).toEqual([{ t: 10, count: 2 }]);
  });

  it('keep procs further apart than a label as marks of their own', () => {
    expect(procMarksOf(procs(10, 15), lane)).toEqual(procs(10, 15));
  });

  it('measure against the label as it grows, so a longer count keeps the next further off', () => {
    // A lone ▾ is 11px, "▾2" 18px: 10px folds the second in, 15px the third, and 25px stands alone.
    expect(procMarksOf(procs(0, 1, 1.5, 2.5), lane)).toEqual([
      { t: 0, count: 3 },
      { t: 2.5, count: 1 },
    ]);
  });

  it('add up shares of procs, as expected value has them', () => {
    const shares = [
      { t: 3, count: 0.25 },
      { t: 3.2, count: 0.5 },
    ];
    expect(procMarksOf(shares, lane)).toEqual([{ t: 3, count: 0.75 }]);
  });

  it('keep every proc a mark of its own till the lane has a width', () => {
    expect(procMarksOf(procs(10, 10.5), { ...lane, width: 0 })).toEqual(procs(10, 10.5));
  });
});
