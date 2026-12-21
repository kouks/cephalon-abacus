import type { Assumption } from './assumption';

/** The rules of a stance's swings the wiki doesn't settle (BIBLE §12). */
export const ON_MELEE = {
  /**
   * The wiki's Condition Overload (Mechanic) page: "Some Melee Stance Multipliers, on inputs with
   * multiple hits", and 171 of the 221 combos in its table. If not, the multiplier raises them too:
   * Orthos Prime's 200% hits read 4,844 and, on a head, 107,573, where it would give 5,966 and 121,678.
   */
  overloadSkipsStance: {
    words:
      'In a swing with hits of different sizes, Condition Overload’s bonus takes none of the stance’s multiplier.',
    default: true,
    settled: true,
    test: 'T-104',
    issue: 274,
    bible: '§12',
  },
} as const satisfies Readonly<Record<string, Assumption>>;
