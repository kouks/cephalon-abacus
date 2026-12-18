import { archivedOf, ordered } from './archive';
import type { Builds } from './builds';
import { comparisonLabel } from './buildTabs';
import { type Compared, type Comparison, comparing, leaving, withBaseline } from './compared';

const NONE: readonly Comparison[] = [];

/** The comparisons, none where there are none yet. */
export const comparisonsOf = ({ comparisons }: Pick<Builds, 'comparisons'>) => comparisons ?? NONE;

/** The comparison on screen, or none where a build is. */
export const shownComparison = (state: Builds): Comparison | undefined =>
  comparisonsOf(state).find(({ id }) => id === state.selected);

/** Whether this id is a comparison's, not a build's. */
export const isComparison = (state: Builds, id: string) =>
  comparisonsOf(state).some((comparison) => comparison.id === id);

/** What the compare functions read of a comparison: every build, and those it compares. */
export const comparingIn = ({ builds }: Builds, { compared }: Comparison) => ({ builds, compared });

const NOTHING: Compared = { colours: {} };

/** What they read of the comparison on screen: nothing compared where none is. */
export const shownComparing = (state: Builds) => ({
  builds: state.builds,
  compared: shownComparison(state)?.compared ?? NOTHING,
});

/** What the tab of the comparison on screen says: "A · Compare · Crit". */
export const shownComparisonName = (state: Builds) => {
  const comparisons = comparisonsOf(state);
  const index = comparisons.findIndex(({ id }) => id === state.selected);
  return comparisonLabel(comparisons[index] ?? {}, Math.max(index, 0));
};

/** The state with one comparison changed. */
export const changed = (
  state: Builds,
  id: string,
  change: (comparison: Comparison) => Comparison,
): Builds => ({
  ...state,
  comparisons: comparisonsOf(state).map((each) => (each.id === id ? change(each) : each)),
});

const withComparison = (state: Builds, made: Omit<Comparison, 'id'>): Builds => {
  const id = `c${String(state.nextId)}`;
  const comparisons = ordered([...comparisonsOf(state), { ...made, id }], archivedOf(state));
  return { ...state, comparisons, selected: id, nextId: state.nextId + 1 };
};

/** A new comparison of the builds of these ids, on screen (ABA-486). */
export const addComparison = (state: Builds, ids: readonly string[]): Builds =>
  withComparison(state, { compared: comparing(ids) });

/** The same comparison again, after the others, on screen: the menu's Duplicate. */
export const duplicateComparison = (state: Builds, id: string): Builds => {
  const comparison = comparisonsOf(state).find((each) => each.id === id);
  return comparison === undefined ? state : withComparison(state, comparison);
};

/** A comparison of these builds now: those it kept keep their colours. */
export const withComparedBuilds = (state: Builds, id: string, ids: readonly string[]): Builds =>
  changed(state, id, (each) => ({ ...each, compared: comparing(ids, each.compared) }));

/** A comparison with a label after "Compare"; an empty one leaves "Compare" alone. */
export const labelComparison = (state: Builds, id: string, label: string): Builds =>
  changed(state, id, (each) => ({ ...each, label: label.trim() }));

/** Without a comparison, the first build on screen if it was. */
export const removeComparison = (state: Builds, id: string): Builds => {
  const comparisons = comparisonsOf(state).filter((each) => each.id !== id);
  const selected = state.selected === id ? (state.builds[0]?.id ?? id) : state.selected;
  return { ...state, comparisons, selected };
};

/** The comparison on screen with this build as its baseline. */
export const withShownBaseline = (state: Builds, buildId: string): Builds => {
  const shown = shownComparison(state);
  if (shown === undefined) return state;
  const { compared } = withBaseline(comparingIn(state, shown), buildId);
  return changed(state, shown.id, (each) => ({ ...each, compared }));
};

/** Every comparison without a build removed; one left short takes the next build, as before. */
export const leavingAll = (before: Builds, after: Builds, id: string): Builds => ({
  ...after,
  comparisons: comparisonsOf(before).map((comparison) => ({
    ...comparison,
    compared: leaving(comparingIn(before, comparison), comparingIn(after, comparison), id).compared,
  })),
});
