import type { BuildTabsProps } from './BuildTabs/BuildTabs';
import type { Place } from './buildTabs';
import type { Kind, Open, Set } from './tabDialogs';

type Acts = Pick<BuildTabsProps, 'onDuplicate' | 'onMove' | 'onArchive' | 'onRestore'>;

/** A tab, a build's or a comparison's, with the label it has and where it is. */
export type Tab = Place & {
  readonly id: string;
  readonly label?: string;
  readonly kind: Kind;
};

/** What a tab's menu item does: the dialog it opens, or the copy, move or archiving it makes. */
export const actionOf =
  (set: Set, { onDuplicate, onMove, onArchive, onRestore }: Acts) =>
  (tab: Tab, label: string, ticked: readonly string[]) =>
  (action: string) => {
    const { id, kind } = tab;
    const calls: Readonly<Record<string, (id: string) => void>> = {
      duplicate: onDuplicate,
      archive: onArchive,
      restore: onRestore,
    };
    calls[action]?.(id);
    if (action === 'left' || action === 'right') {
      const to = tab[action];
      if (to !== undefined) onMove(id, to);
    }
    const opens: Readonly<Record<string, Open>> = {
      rename: { dialog: 'rename', id, name: tab.label ?? '', kind },
      weapon: { dialog: 'weapon', id },
      builds: { dialog: 'picks', id, ticked },
      remove: { dialog: 'remove', id, label, kind },
    };
    set(opens[action]);
  };
