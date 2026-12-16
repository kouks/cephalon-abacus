import { COMPARE } from './buildTabs';
import { type Compared, type Comparison, comparing, keptCompared, MOST_COMPARED } from './compared';

type Kept = {
  readonly builds: readonly { readonly id: string }[];
  readonly selected: string;
  /** One past every build's and comparison's id. */
  readonly nextId: number;
  readonly comparisons?: readonly Comparison[] | undefined;
  /** The one Compare tab's builds, kept before there were several (ABA-405). */
  readonly compared?: Compared | undefined;
};

/** Whether this is kept from before ABA-486: one Compare tab, which there was with two builds. */
const isOne = ({ comparisons, compared, selected, builds }: Kept) =>
  comparisons === undefined &&
  (compared !== undefined || selected === COMPARE) &&
  builds.length > 1;

/**
 * Kept comparisons, each without the builds that are gone, or the first six where too few are left;
 * and kept from before there were several, its one Compare as a comparison, on screen if it was.
 */
export const keptComparisons = (kept: Kept) => {
  const { builds, nextId } = kept;
  const firstSix = builds.slice(0, MOST_COMPARED).map(({ id }) => id);
  const settle = (compared: Compared | undefined) =>
    (compared === undefined ? undefined : keptCompared({ builds, compared })) ??
    comparing(firstSix);
  if (!isOne(kept)) {
    const comparisons = (kept.comparisons ?? []).map((each) => ({
      ...each,
      compared: settle(each.compared),
    }));
    return { comparisons, selected: kept.selected, nextId };
  }
  const id = `c${String(nextId)}`;
  const selected = kept.selected === COMPARE ? id : kept.selected;
  return { comparisons: [{ id, compared: settle(kept.compared) }], selected, nextId: nextId + 1 };
};
