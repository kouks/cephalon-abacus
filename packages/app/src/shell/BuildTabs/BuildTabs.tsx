import { AlertDialog } from '@/ui/AlertDialog/AlertDialog';
import { Button } from '@/ui/Button/Button';
import { Dialog } from '@/ui/Dialog/Dialog';
import { Menu } from '@/ui/Menu/Menu';
import { TextField } from '@/ui/TextField/TextField';

import type { BuildTab } from '../buildTabs';
import * as styles from './BuildTabs.css';
import { useBuildTabs } from './BuildTabs.hooks';

export type BuildTabsProps = {
  readonly builds: readonly BuildTab[];
  /** A build's id, or `COMPARE`. */
  readonly selected: string;
  readonly onSelect: (id: string) => void;
  readonly onAdd: () => void;
  readonly onCopy: (id: string) => void;
  readonly onRename: (id: string, name: string) => void;
  readonly onRemove: (id: string) => void;
};

/**
 * The builds, each with its actions (rename, copy, remove), Compare once there are two, and a
 * button that adds one. Removing asks first, as a build can't come back.
 */
export const BuildTabs = (props: BuildTabsProps) => {
  const tabs = useBuildTabs(props);
  return (
    <nav aria-label="Builds" className={styles.nav}>
      <ul className={styles.list}>
        {tabs.items.map(({ id, label, tab, actions }) => (
          <li key={id} className={styles.item}>
            <Button variant="ghost" {...tab}>
              {label}
            </Button>
            {actions !== undefined && <Menu {...actions} />}
          </li>
        ))}
      </ul>
      <Button variant="ghost" icon="plus" onPress={props.onAdd}>
        Build
      </Button>
      <Dialog
        title="Rename build"
        {...tabs.rename.dialog}
        actions={<Button {...tabs.rename.confirm}>Rename</Button>}
      >
        <TextField label="Name" {...tabs.rename.field} />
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
