import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';
import { GridList, GridListItem } from 'react-aria-components';

import { Dialog } from '@/ui/Dialog/Dialog';
import { EmptyState } from '@/ui/EmptyState/EmptyState';

import { ModCard } from '../ModCard/ModCard';
import * as styles from './ArcaneDialog.css';
import { useArcaneDialog } from './ArcaneDialog.hooks';

export type ArcaneDialogProps = {
  readonly weapon: Weapon;
  /** Every module there is to pick from: the library's and the user's. */
  readonly modules: readonly Module[];
  /** What the build has on already: left out of the list. */
  readonly equipped: readonly Module[];
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
  /** An arcane picked by click or keyboard, at its max rank. */
  readonly onPick: (modId: string, rank: number) => void;
};

/**
 * The weapon's arcanes that aren't on, as cards, as the game lists them. A click or Enter picks one
 * and closes the dialog; focus goes back to the slot that opened it.
 */
export const ArcaneDialog = (props: ArcaneDialogProps) => {
  const dialog = useArcaneDialog(props);
  return (
    <Dialog title={dialog.title} isOpen={props.isOpen} onOpenChange={props.onOpenChange}>
      <GridList
        aria-label={dialog.title}
        layout="grid"
        className={styles.list}
        onAction={dialog.handleAction}
        renderEmptyState={() => <EmptyState title="Nothing fits">{dialog.emptyText}</EmptyState>}
      >
        {dialog.arcanes.map((mod) => (
          <GridListItem key={mod.id} id={mod.id} textValue={mod.name} className={styles.item}>
            <ModCard mod={mod} />
          </GridListItem>
        ))}
      </GridList>
    </Dialog>
  );
};
