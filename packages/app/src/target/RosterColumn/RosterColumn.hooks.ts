import { addField, kindRows, rosterOf, totalRow } from '../rosterFields';
import type { RosterColumnProps } from './RosterColumn';

/** The roster's rows, what they come to, and the search that adds a kind. */
export const useRosterColumn = (props: RosterColumnProps) => {
  const roster = rosterOf(props);
  return { rows: kindRows(roster), total: totalRow(roster), add: addField(roster) };
};
