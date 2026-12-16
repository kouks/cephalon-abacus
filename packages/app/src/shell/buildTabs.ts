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

/** Where a tab is, and whether it may leave the tabs shown: the last build shown can't. */
export type Place = Neighbours & { readonly canLeave: boolean };

/** Its edits, then its moves, then archive and delete, each group ruled off (ABA-501). */
const edit = (id: string, label: string, icon: 'pencil' | 'swap' | 'copy') =>
  ({ id, label, icon, group: 'edit' }) as const;

const ARROWS = { left: 'arrowLeft', right: 'arrowRight' } as const;

/** A move, where there is room: dragging isn't the only way (ABA-489, WCAG 2.5.7). */
const move = (side: 'left' | 'right', to: string | undefined) =>
  to === undefined ? [] : [{ id: side, label: `Move ${side}`, icon: ARROWS[side], group: 'move' }];

const movesOf = ({ left, right }: Neighbours) => [...move('left', left), ...move('right', right)];

const SHELF = [
  { id: 'archive', label: 'Archive', icon: 'archive', group: 'shelf' },
  { id: 'remove', label: 'Delete', icon: 'bin', group: 'shelf', tone: 'danger' },
] as const;

/** A build tab's actions: archive and delete only where another build would be shown. */
export const actionItems = (place: Place) => [
  edit('rename', 'Rename', 'pencil'),
  edit('weapon', 'Change weapon', 'swap'),
  edit('duplicate', 'Duplicate', 'copy'),
  ...movesOf(place),
  ...(place.canLeave ? SHELF : []),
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

/** What is archived, by kind: a comparison by its label alone, "Compare" with none (ABA-501). */
export const shelvedOf = (tabs: {
  readonly builds: readonly BuildTab[];
  readonly comparisons: readonly ComparisonTab[];
  readonly archived: readonly string[];
}) => ({
  builds: tabs.builds
    .filter(({ id }) => tabs.archived.includes(id))
    .map((build) => ({ id: build.id, name: buildName(build) })),
  comparisons: tabs.comparisons
    .filter(({ id }) => tabs.archived.includes(id))
    .map(({ id, label }) => ({
      id,
      name: label === undefined || label === '' ? 'Compare' : label,
    })),
});

/** A comparison tab's actions. */
export const comparisonActions = (place: Place) => [
  edit('rename', 'Rename', 'pencil'),
  edit('builds', 'Change builds', 'swap'),
  edit('duplicate', 'Duplicate', 'copy'),
  ...movesOf(place),
  ...SHELF,
];
