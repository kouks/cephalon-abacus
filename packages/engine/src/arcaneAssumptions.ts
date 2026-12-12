/** A rule the wiki doesn't settle: what the engine assumes, and the in-game test that decides it. */
export type Assumption = {
  readonly default: boolean;
  /** The in-game test that settles it (BIBLE §16). */
  readonly test: `T-${number}`;
  /** The BIBLE section that states the rule. */
  readonly bible: `§${number}`;
};

/** The rules of arcanes the wiki doesn't settle, which the hooks that do them read (BIBLE §13). */
export const ARCANE_ASSUMPTIONS = {
  /** Primary Debilitate's base status is either at random. If not, always the first: Blast's Heat. */
  debilitatePicksAtRandom: { default: true, test: 'T-110', bible: '§13' },
  /** Melee Afflictions adds 12 stacks on Lifted, the bug its page reports. If not, 6, as on the rest. */
  afflictionsTwiceOnLifted: { default: true, test: 'T-111', bible: '§13' },
} as const satisfies Readonly<Record<string, Assumption>>;
