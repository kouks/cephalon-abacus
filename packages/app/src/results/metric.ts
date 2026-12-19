/** What a headline metric shows: its value, and how it may have come out over many runs. */
export type Metric = {
  readonly label: string;
  /** Absent: not known yet. */
  readonly value?: number;
  /** `killed` is how many of a battle group died, of its `of` (ABA-577). */
  readonly unit: 'damage' | 'seconds' | 'killed';
  readonly of?: number;
  /** Where the middle 80% of a Monte Carlo fight's runs came out, and how many runs there were. */
  readonly spread?: { readonly p10: number; readonly p90: number; readonly runs: number };
  readonly note?: string;
};
