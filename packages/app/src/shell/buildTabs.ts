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

/** The page's title on the build screen: "Felarx · Viral crit – Cephalon Abacus" (ABA-397). */
export const pageTitleOf = (tab: BuildTab) => `${namesOf(tab).join(' · ')} – Cephalon Abacus`;

/** A build tab's actions: remove only where another build would be left. */
export const actionItems = (count: number) => [
  { id: 'rename', label: 'Rename' },
  { id: 'weapon', label: 'Change weapon' },
  { id: 'duplicate', label: 'Duplicate' },
  ...(count > 1 ? [{ id: 'remove', label: 'Remove' }] : []),
];
