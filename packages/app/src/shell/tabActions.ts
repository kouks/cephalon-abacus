import type { BuildTabsProps } from './BuildTabs/BuildTabs';
import type { Neighbours } from './buildTabs';
import type { Kind, Open, Set } from './tabDialogs';

type Acts = Pick<BuildTabsProps, 'onDuplicate' | 'onMove'>;

/** A tab, a build's or a comparison's, with the label it has and the tabs either side. */
export type Tab = Neighbours & {
  readonly id: string;
  readonly label?: string;
  readonly kind: Kind;
};

/** What a tab's menu item does: the dialog it opens, the copy it makes, or the move. */
export const actionOf =
  (set: Set, { onDuplicate, onMove }: Acts) =>
  (tab: Tab, label: string, ticked: readonly string[]) =>
  (action: string) => {
    const { id, kind } = tab;
    if (action === 'duplicate') onDuplicate(id);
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
