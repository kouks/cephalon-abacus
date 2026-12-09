/** A build as its tab names it. */
export type BuildTab = { readonly id: string; readonly name: string };

/** The id of the Compare tab, which no build has. */
export const COMPARE = 'compare';

/** A build's letter, by its place: A, B, … Z, then its number. */
export const letterOf = (index: number) =>
  index < 26 ? String.fromCharCode(65 + index) : String(index + 1);

/** What its tab says: "A · Felarx". */
export const tabLabel = (build: BuildTab, index: number) => `${letterOf(index)} · ${build.name}`;

/** A build tab's actions: remove only where another build would be left. */
export const actionItems = (count: number) => [
  { id: 'rename', label: 'Rename' },
  { id: 'copy', label: 'Copy' },
  ...(count > 1 ? [{ id: 'remove', label: 'Remove' }] : []),
];
