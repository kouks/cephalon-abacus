import type { Assumption } from './assumption';

/** The rules of arcanes the wiki doesn't settle, which the hooks that do them read (BIBLE §13). */
export const ON_ARCANES = {
  /** If not, always the first: Corrosive's Electricity. Confirmed: 9 and 7, 11 and 13, 15 and 15. */
  debilitatePicksAtRandom: {
    words: 'Primary Debilitate gives either base status of a combined one, at random.',
    default: true,
    settled: true,
    test: 'T-110',
    issue: 327,
    bible: '§13',
  },
  /** If not, 6, as on the rest. */
  afflictionsTwiceOnLifted: {
    words:
      'Melee Afflictions adds 12 stacks on Lifted, the bug its page reports, and 6 on the rest.',
    default: true,
    settled: false,
    test: 'T-111',
    issue: 354,
    bible: '§13',
  },
} as const satisfies Readonly<Record<string, Assumption>>;
