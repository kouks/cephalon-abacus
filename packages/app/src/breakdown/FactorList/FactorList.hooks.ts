import { factorRows } from '../factors';
import type { FactorListProps } from './FactorList';

/** The factors that change the number, and those at 1x apart. */
export const useFactorList = ({ factors, nameOf }: FactorListProps) => {
  const rows = factorRows(factors, nameOf);
  const cells = (isOne: boolean) =>
    rows
      .filter((row) => row.isOne === isOne)
      .map(({ name, type, value, from }) => [name, type, value, from]);
  const folded = cells(true);
  return {
    columns: ['Factor', 'Type', 'Value', 'From'],
    shown: cells(false),
    folded: {
      title: `${String(folded.length)} ${folded.length === 1 ? 'factor' : 'factors'} at 1x`,
      rows: folded,
    },
  };
};
