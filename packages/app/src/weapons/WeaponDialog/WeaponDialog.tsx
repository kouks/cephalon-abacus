import type { Weapon } from '@abacus/data/schema/weapon';

import { Button } from '@/ui/Button/Button';
import { Dialog } from '@/ui/Dialog/Dialog';
import { defined } from '@/ui/props';
import { TextField } from '@/ui/TextField/TextField';

import { WeaponPicker } from '../WeaponPicker/WeaponPicker';
import * as styles from './WeaponDialog.css';
import { useWeaponDialog } from './WeaponDialog.hooks';

export type WeaponDialogProps = {
  /** "Add build", or "Change weapon" for a build there is: its button says it too. */
  readonly title: string;
  /** The library's weapons and the user's own. */
  readonly weapons: readonly Weapon[];
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
  /**
   * A new build's place among the tabs, from 0: a new build is named (ABA-488), and the header
   * reads as its tab will. Rename names a build there is.
   */
  readonly place?: number;
  /** The weapon picked, which adds the build or moves it, and the name typed, empty where none. */
  readonly onPick: (weaponId: string, name: string) => void;
};

/**
 * A build's weapon, as it is added or as it changes: the weapon first, the name after, and the
 * button that does it. The one dialog the tabs and the landing page's call open.
 */
export const WeaponDialog = (props: WeaponDialogProps) => {
  const dialog = useWeaponDialog(props);
  return (
    <Dialog
      title={props.title}
      isOpen={props.isOpen}
      onOpenChange={props.onOpenChange}
      {...defined({ detail: dialog.detail })}
      actions={
        <Button
          variant="primary"
          onPress={dialog.handleConfirm}
          {...defined({ disabledReason: dialog.disabledReason })}
        >
          {props.title}
        </Button>
      }
    >
      <div className={styles.fields}>
        <WeaponPicker weapons={props.weapons} onChange={dialog.handleWeapon} />
        {dialog.name !== undefined && <TextField label="Name" {...dialog.name} />}
      </div>
    </Dialog>
  );
};
