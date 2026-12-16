/** A build as its tab names it: its weapon's name, and the label the player gave it, if not empty. */
export type BuildTab = { readonly id: string; readonly name: string; readonly label?: string };

/** The id of the Compare tab, which no build has. */
export const COMPARE = 'compare';

/** A build's letter, by its place: A, B, … Z, then its number. */
export const letterOf = (index: number) =>
  index < 26 ? String.fromCharCode(65 + index) : String(index + 1);

const namesOf = ({ name, label }: BuildTab) =>
  [name, label].filter((part) => part !== undefined && part !== '');

/** What its tab says: "A · Felarx", or "A · Felarx · Viral crit" once labelled. */
export const tabLabel = (tab: BuildTab, index: number) =>
  [letterOf(index), ...namesOf(tab)].join(' · ');

/** A build by its weapon and label, without its letter: "Felarx · Viral crit". */
export const buildName = (tab: BuildTab) => namesOf(tab).join(' · ');

/** The page's title on the build screen: "Felarx · Viral crit – Cephalon Abacus" (ABA-397). */
export const pageTitleOf = (tab: BuildTab) => `${buildName(tab)} – Cephalon Abacus`;

/** The tabs either side of one, among its kind's shown, where it has them. */
export type Neighbours = { readonly left: string | undefined; readonly right: string | undefined };

/** Where a tab is: whether it is archived (ABA-490), and whether it may leave the tabs shown. */
export type Place = Neighbours & { readonly isArchived: boolean; readonly canLeave: boolean };

/** Archive, or Restore where it is archived; the last build shown can't leave the tabs. */
const shelfOf = ({ isArchived, canLeave }: Place) => {
  if (isArchived) return [{ id: 'restore', label: 'Restore' }];
  return canLeave ? [{ id: 'archive', label: 'Archive' }] : [];
};

const REMOVE = { id: 'remove', label: 'Remove' };

/** Move left and right where there is room: dragging isn't the only way (ABA-489, WCAG 2.5.7). */
const movesOf = ({ left, right }: Neighbours) => [
  ...(left === undefined ? [] : [{ id: 'left', label: 'Move left' }]),
  ...(right === undefined ? [] : [{ id: 'right', label: 'Move right' }]),
];

/** A build tab's actions: archive and remove only where another build would be shown. */
export const actionItems = (place: Place) => [
  { id: 'rename', label: 'Rename' },
  { id: 'weapon', label: 'Change weapon' },
  { id: 'duplicate', label: 'Duplicate' },
  ...movesOf(place),
  ...shelfOf(place),
  ...(place.isArchived || place.canLeave ? [REMOVE] : []),
];

/** A comparison as its tab names it (ABA-486): its label, and the builds it compares, by id. */
export type ComparisonTab = {
  readonly id: string;
  readonly label?: string;
  readonly builds: readonly string[];
};

/** A comparison by its label, without its letter: "Compare · Crit". */
export const comparisonName = ({ label }: Pick<ComparisonTab, 'label'>) =>
  label === undefined || label === '' ? 'Compare' : `Compare · ${label}`;

/** What a comparison's tab says: "A · Compare", or "A · Compare · Crit" once labelled. */
export const comparisonLabel = (comparison: Pick<ComparisonTab, 'label'>, index: number) =>
  `${letterOf(index)} · ${comparisonName(comparison)}`;

/** A comparison tab's actions. */
export const comparisonActions = (place: Place) => [
  { id: 'rename', label: 'Rename' },
  { id: 'builds', label: 'Change builds' },
  { id: 'duplicate', label: 'Duplicate' },
  ...movesOf(place),
  ...shelfOf(place),
  REMOVE,
];
