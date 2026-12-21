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
  /** If not, one, as on the rest. Confirmed: 12 stacks after three slams that lift, 6 after a heavy attack. */
  afflictionsTwiceOnLifted: {
    words:
      'Melee Afflictions hits twice on Lifted, for 12 stacks of each status, and once on the rest.',
    default: true,
    settled: true,
    test: 'T-139',
    issue: 739,
    bible: '§13',
  },
} as const satisfies Readonly<Record<string, Assumption>>;
