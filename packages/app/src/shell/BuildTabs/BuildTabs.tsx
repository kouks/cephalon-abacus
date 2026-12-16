import type { Weapon } from '@abacus/data/schema/weapon';

import { AlertDialog } from '@/ui/AlertDialog/AlertDialog';
import { Button } from '@/ui/Button/Button';
import { Dialog } from '@/ui/Dialog/Dialog';
import { Menu } from '@/ui/Menu/Menu';
import { TextField } from '@/ui/TextField/TextField';
import { WeaponPicker } from '@/weapons/WeaponPicker/WeaponPicker';

import type { BuildTab } from '../buildTabs';
import * as styles from './BuildTabs.css';
import { useBuildTabs } from './BuildTabs.hooks';

export type BuildTabsProps = {
  readonly builds: readonly BuildTab[];
  /** A build's id, or `COMPARE`. */
  readonly selected: string;
  /** How many builds the Compare tab compares, which it says: "Compare 3". */
  readonly compared: number;
  readonly onSelect: (id: string) => void;
  /** What a new build can be for: the library's weapons and the user's own. */
  readonly weapons: readonly Weapon[];
  /** A new build, bare, of the weapon picked. */
  readonly onAdd: (weaponId: string) => void;
  readonly onDuplicate: (id: string) => void;
  /** The build of this id, moved to the weapon picked: the mods that fit stay. */
  readonly onChangeWeapon: (id: string, weaponId: string) => void;
  /** A label after the build's weapon; an empty one clears it. */
  readonly onRename: (id: string, label: string) => void;
  readonly onRemove: (id: string) => void;
};

type AddProps = ReturnType<typeof useBuildTabs>['add'] & Pick<BuildTabsProps, 'weapons'>;

/** The button that adds a build, and the dialog that picks its weapon, or a build's new one. */
const Add = ({ open, title, dialog, weapons, handleWeapon }: AddProps) => (
  <>
    <Button variant="ghost" icon="plus" onPress={open}>
      Build
    </Button>
    <Dialog title={title} {...dialog}>
      <WeaponPicker weapons={weapons} onChange={handleWeapon} />
    </Dialog>
  </>
);

/**
 * The builds, each named by its weapon and label, with its actions (rename, change weapon, duplicate,
 * remove) behind its chevron or a right-click, Compare once there are two, and a button that adds one for the weapon picked. Removing
 * asks first, as a build can't come back.
 */
export const BuildTabs = (props: BuildTabsProps) => {
  const tabs = useBuildTabs(props);
  return (
    <nav aria-label="Builds" className={styles.nav}>
      <ul className={styles.list}>
        {tabs.items.map(({ id, label, tab, actions, handleContextMenu }) => (
          // A right-click on a build's tab opens its menu, as its chevron does; Compare has none.
          <li key={id} className={styles.item} onContextMenu={handleContextMenu}>
            <Button variant="ghost" {...tab}>
              {label}
            </Button>
            {actions !== undefined && <Menu {...actions} />}
          </li>
        ))}
      </ul>
      <Add {...tabs.add} weapons={props.weapons} />
      <Dialog
        title="Rename build"
        {...tabs.rename.dialog}
        actions={<Button {...tabs.rename.confirm}>Rename</Button>}
      >
        <TextField
          label="Label"
          description="After the weapon's name on its tab. Left empty, the tab names the weapon alone."
          {...tabs.rename.field}
        />
      </Dialog>
      <AlertDialog
        title="Remove build"
        confirmLabel="Remove build"
        isDestructive
        isOpen={tabs.remove.isOpen}
        onOpenChange={tabs.remove.onOpenChange}
        onConfirm={tabs.remove.onConfirm}
      >
        {tabs.remove.text}
      </AlertDialog>
    </nav>
  );
};
