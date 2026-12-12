import type { Assumption, AssumptionName } from '@abacus/engine';
import { ASSUMPTIONS } from '@abacus/engine';

const ISSUES = 'https://github.com/kouks/cephalon-abacus/issues/';

/** An assumption as the app shows it: what it assumes, its in-game test, and whether that settled it. */
export type AssumedRow = {
  readonly name: AssumptionName;
  readonly words: string;
  readonly test: string;
  /** The test's GitHub issue, where it has one. */
  readonly href?: string;
  readonly isOpen: boolean;
};

const NAMES = Object.keys(ASSUMPTIONS) as readonly AssumptionName[];

const rowOf = (name: AssumptionName): AssumedRow => {
  const { words, test, issue, settled }: Assumption = ASSUMPTIONS[name];
  const href = issue === undefined ? {} : { href: `${ISSUES}${String(issue)}` };
  return { name, words, test, isOpen: !settled, ...href };
};

/** Each of these once, the open ones first, then in the engine's order (ABA-287). */
export const assumedRows = (names: readonly AssumptionName[]): readonly AssumedRow[] => {
  const rows = NAMES.filter((name) => names.includes(name)).map(rowOf);
  return [...rows.filter((row) => row.isOpen), ...rows.filter((row) => !row.isOpen)];
};

/** Every assumption the engine has. */
export const ALL_ASSUMED = assumedRows(NAMES);
