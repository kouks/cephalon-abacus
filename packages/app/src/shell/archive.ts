import type { Builds } from './builds';

const NONE: readonly string[] = [];

/** The ids of the builds and comparisons archived, their tabs out of the way (ABA-490). */
export const archivedOf = ({ archived }: Pick<Builds, 'archived'>) => archived ?? NONE;

export const isArchived = (state: Pick<Builds, 'archived'>, id: string) =>
  archivedOf(state).includes(id);

/** The shown, then the archived, each in its order: the shown tabs' letters run on without gaps. */
export const ordered = <T extends { readonly id: string }>(
  list: readonly T[],
  archived: readonly string[],
): readonly T[] => [
  ...list.filter(({ id }) => !archived.includes(id)),
  ...list.filter(({ id }) => archived.includes(id)),
];

/** The builds and comparisons in order with these archived; kept state drops an empty list. */
const withArchived = (state: Builds, archived: readonly string[]): Builds => ({
  ...state,
  builds: ordered(state.builds, archived),
  ...(state.comparisons !== undefined && { comparisons: ordered(state.comparisons, archived) }),
  archived,
});

/** The builds whose tabs show. */
export const shownBuilds = (state: Builds) =>
  state.builds.filter(({ id }) => !isArchived(state, id));

/**
 * A build or comparison archived, its tab after the others', and the first build's on screen where
 * its was. The last build shown stays, as the last build does.
 */
export const archiveTab = (state: Builds, id: string): Builds => {
  if (isArchived(state, id) || shownBuilds(state).every((build) => build.id === id)) return state;
  const next = withArchived(state, [...archivedOf(state), id]);
  return state.selected === id ? { ...next, selected: next.builds[0]?.id ?? id } : next;
};

/** A build or comparison back among the tabs, the last shown of its kind. */
export const restoreTab = (state: Builds, id: string): Builds =>
  withArchived(
    state,
    archivedOf(state).filter((each) => each !== id),
  );

/**
 * A build or comparison on screen, restored first where it is archived, the last of its kind: what
 * is archived is never on screen (ABA-501). A tab, the archive and a Compare column's head open so.
 */
export const openTab = (state: Builds, id: string): Builds => ({
  ...(isArchived(state, id) ? restoreTab(state, id) : state),
  selected: id,
});
