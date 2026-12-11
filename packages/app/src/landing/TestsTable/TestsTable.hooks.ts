import { formatDamage } from '@/format/numbers';

import type { TestsTableProps } from './TestsTable';

/** "All 81 match · 5 shown", and each test's numbers as the game shows them. */
export const useTestsTable = ({ count, tests }: TestsTableProps) => ({
  summary: `All ${String(count)} match · ${String(tests.length)} shown`,
  rows: tests.map((test) => ({
    ...test,
    inGame: formatDamage(test.inGame),
    abacus: formatDamage(test.abacus),
  })),
});
