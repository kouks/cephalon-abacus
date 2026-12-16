import { isArchived } from './archive';
import type { Builds } from './builds';
import { comparisonsOf, isComparison } from './comparisons';

/**
 * The list with the item of `id` in the place of `to`'s, those between one place along: E dropped
 * on C goes before it, B dropped on D after it. Unchanged where either isn't in it (ABA-489).
 */
export const movedIn = <T extends { readonly id: string }>(
  list: readonly T[],
  id: string,
  to: string,
): readonly T[] => {
  const item = list.find((each) => each.id === id);
  const at = list.findIndex((each) => each.id === to);
  if (item === undefined || at === -1) return list;
  const rest = list.filter((each) => each !== item);
  return [...rest.slice(0, at), item, ...rest.slice(at)];
};

/** A build's or comparison's tab moved to another of its kind's place; comparisons name builds by id. */
export const moveTab = (state: Builds, id: string, to: string): Builds => {
  // An archived tab keeps its place after the others (ABA-490).
  if (isArchived(state, id) || isArchived(state, to)) return state;
  return isComparison(state, id)
    ? { ...state, comparisons: movedIn(comparisonsOf(state), id, to) }
    : { ...state, builds: movedIn(state.builds, id, to) };
};
