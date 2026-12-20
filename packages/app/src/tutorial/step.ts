/** The tutorial's parts, in order, each some of its steps. */
export const PARTS = [
  'Target',
  'Mods',
  'Fight conditions',
  'The run',
  'Reading the fight',
] as const;

/** What the page has shown since the tutorial was started or picked up: there now, or gone again. */
export type Sight = 'unseen' | 'there' | 'gone';

/** The steps that are done by looking, not by a change of the build. */
export type Sights = {
  /** The dialog that picks a target. */
  readonly targetDialog: Sight;
  /** A run picked to analyze, other than the median the screen starts at. */
  readonly pickedRun: Sight;
  /** A shot of the events, opened to its hits. */
  readonly openShot: Sight;
};

/** What the steps read of the build, its fight and the page, to tell whether they are done. */
export type Seen = Sights & {
  /** How many mods are on, the exilus with them. */
  readonly mods: number;
  readonly hasArcane: boolean;
  /** Whether the Conditionals tab has a row to set: without one, there is nothing to do. */
  readonly hasConditionals: boolean;
  /** Whether any starts other than as a new build has it. */
  readonly isConditionalSet: boolean;
  readonly hasBuff: boolean;
  readonly isMonteCarlo: boolean;
  /** Whether a Monte Carlo fight of the build as it is now is in. */
  readonly hasRuns: boolean;
};

export type Step = {
  readonly part: (typeof PARTS)[number];
  readonly title: string;
  readonly text: string;
  /**
   * What the ring goes round and Show me shows: the first of these selectors on the page, from the
   * innermost out, so that it moves into a dialog or a tab as it opens.
   */
  readonly ring: readonly string[];
  /** Whether it is done. Absent: it is there to read, and Next passes it. */
  readonly isMet?: (seen: Seen) => boolean;
  /** Where there is nothing to do it with: what it says instead, to read. */
  readonly without?: { readonly isSo: (seen: Seen) => boolean; readonly text: string };
};
