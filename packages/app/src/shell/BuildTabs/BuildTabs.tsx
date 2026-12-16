import type { Weapon } from '@abacus/data/schema/weapon';

import { ComparisonDialog } from '@/compare/ComparisonDialog/ComparisonDialog';
import { AlertDialog } from '@/ui/AlertDialog/AlertDialog';
import { Button } from '@/ui/Button/Button';
import { Dialog } from '@/ui/Dialog/Dialog';
import { Menu } from '@/ui/Menu/Menu';
import { TextField } from '@/ui/TextField/TextField';
import { WeaponPicker } from '@/weapons/WeaponPicker/WeaponPicker';

import type { BuildTab, ComparisonTab } from '../buildTabs';
import * as styles from './BuildTabs.css';
import { useBuildTabs } from './BuildTabs.hooks';

export type BuildTabsProps = {
  readonly builds: readonly BuildTab[];
  /** The comparisons, each a tab after the builds' (ABA-486). */
  readonly comparisons: readonly ComparisonTab[];
  /** A build's id, or a comparison's. */
  readonly selected: string;
  readonly onSelect: (id: string) => void;
  /** What a new build can be for: the library's weapons and the user's own. */
  readonly weapons: readonly Weapon[];
  /** A new build, bare, of the weapon picked. */
  readonly onAdd: (weaponId: string) => void;
  /** A new comparison of the builds picked. */
  readonly onCompare: (ids: readonly string[]) => void;
  /** The build of this id, moved to the weapon picked: the mods that fit stay. */
  readonly onChangeWeapon: (id: string, weaponId: string) => void;
  /** The comparison of this id, comparing the builds picked now. */
  readonly onChangeCompared: (id: string, ids: readonly string[]) => void;
  /** These take a build's id or a comparison's. */
  readonly onDuplicate: (id: string) => void;
  /** A label after the build's weapon or the comparison's "Compare"; an empty one clears it. */
  readonly onRename: (id: string, label: string) => void;
  readonly onRemove: (id: string) => void;
};

type Tabs = ReturnType<typeof useBuildTabs>;

/** The dialogs the tabs open: a build's weapon, a comparison's builds, a label, a removal. */
const Dialogs = ({
  tabs,
  weapons,
}: {
  readonly tabs: Tabs;
  readonly weapons: readonly Weapon[];
}) => (
  <>
    <Dialog
      title={tabs.weapon.title}
      isOpen={tabs.weapon.isOpen}
      onOpenChange={tabs.weapon.onOpenChange}
    >
      <WeaponPicker weapons={weapons} onChange={tabs.weapon.handleWeapon} />
    </Dialog>
    <ComparisonDialog builds={tabs.choices} {...tabs.picks} />
    <Dialog
      title={tabs.rename.title}
      isOpen={tabs.rename.isOpen}
      onOpenChange={tabs.rename.onOpenChange}
      actions={<Button {...tabs.rename.confirm}>Rename</Button>}
    >
      <TextField label="Label" description={tabs.rename.description} {...tabs.rename.field} />
    </Dialog>
    <AlertDialog
      title={tabs.remove.title}
      confirmLabel={tabs.remove.confirmLabel}
      isDestructive
      isOpen={tabs.remove.isOpen}
      onOpenChange={tabs.remove.onOpenChange}
      onConfirm={tabs.remove.onConfirm}
    >
      {tabs.remove.text}
    </AlertDialog>
  </>
);

/**
 * The builds, each named by its weapon and label, then the comparisons (ABA-486), each tab with its
 * actions behind its chevron or a right-click, and the buttons that add a build of the weapon
 * picked and, with two builds, a comparison of those picked. Removing asks first.
 */
export const BuildTabs = (props: BuildTabsProps) => {
  const tabs = useBuildTabs(props);
  return (
    <nav aria-label="Builds" className={styles.nav}>
      <ul className={styles.list}>
        {tabs.items.map(({ id, label, tab, actions, handleContextMenu }) => (
          // A right-click on a tab opens its menu, as its chevron does.
          <li key={id} className={styles.item} onContextMenu={handleContextMenu}>
            <Button variant="ghost" {...tab}>
              {label}
            </Button>
            <Menu {...actions} />
          </li>
        ))}
      </ul>
      <Button variant="ghost" icon="plus" onPress={tabs.handleAdd}>
        Build
      </Button>
      {tabs.handleCompare !== undefined && (
        <Button variant="ghost" icon="plus" onPress={tabs.handleCompare}>
          Compare
        </Button>
      )}
      <Dialogs tabs={tabs} weapons={props.weapons} />
    </nav>
  );
};
