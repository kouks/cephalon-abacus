import { addField, kindRows, rosterOf, totalRow } from '../rosterFields';
import type { RosterColumnProps } from './RosterColumn';

/** The roster's rows, what they come to, whether any share is an estimate, and the search that adds a kind. */
export const useRosterColumn = (props: RosterColumnProps) => {
  const roster = rosterOf(props);
  const rows = kindRows(roster);
  const hasEstimates = rows.some(({ isEstimate }) => isEstimate);
  return { rows, total: totalRow(roster), hasEstimates, add: addField(roster) };
};
