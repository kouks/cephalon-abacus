/** A rule the wiki doesn't settle: what the engine assumes, and the in-game test that decides it. */
export type Assumption = {
  /** What it assumes, as the engine does by default, in a sentence a player reads (ABA-287). */
  readonly words: string;
  readonly default: boolean;
  /** An in-game test has settled it, either way; the default is what the test found. */
  readonly settled: boolean;
  /** The in-game test that settles it (BIBLE §16). */
  readonly test: `T-${number}`;
  /** The test's GitHub issue, where it has one: those before T-69 mostly don't. */
  readonly issue?: number;
  /** The BIBLE section that states the rule. */
  readonly bible: `§${number}`;
};
