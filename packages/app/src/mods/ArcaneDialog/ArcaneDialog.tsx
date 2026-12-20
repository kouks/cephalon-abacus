import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';
import { GridList, GridListHeader, GridListItem, GridListSection } from 'react-aria-components';

import { Button } from '@/ui/Button/Button';
import { Dialog } from '@/ui/Dialog/Dialog';
import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { SearchField } from '@/ui/SearchField/SearchField';

import type { ArcaneGroup } from '../arcaneGroups';
import { ArcaneRow } from '../ArcaneRow/ArcaneRow';
import { GivesMark } from '../GivesMark/GivesMark';
import { maxRankOf } from '../pickable';
import type { Equipped } from '../slots';
import * as styles from './ArcaneDialog.css';
import { useArcaneDialog } from './ArcaneDialog.hooks';

export type ArcaneDialogProps = {
  readonly weapon: Weapon;
  /** Every module there is to pick from: the library's and the user's. */
  readonly modules: readonly Module[];
  /** What the build has on already: left out of the list. */
  readonly equipped: readonly Module[];
  /** The arcane in the slot, at its rank. */
  readonly inSlot: Equipped | undefined;
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
  /** An arcane picked by click or keyboard, at its max rank. */
  readonly onPick: (modId: string, rank: number) => void;
  /** Empties the slot. */
  readonly onRemove: () => void;
};

type InSlotProps = { readonly equipped: Equipped; readonly onRemove: () => void };

const InSlot = ({ equipped, onRemove }: InSlotProps) => (
  <section aria-label="In the slot" className={styles.inSlot}>
    <h3 className={styles.slotHead}>In the slot</h3>
    <div className={styles.slot}>
      <ArcaneRow mod={equipped.mod} rank={equipped.rank} />
      <Button onPress={onRemove}>Remove</Button>
    </div>
  </section>
);

const Group = ({ mark, title, arcanes }: ArcaneGroup) => (
  <GridListSection id={mark} className={styles.group}>
    <GridListHeader className={styles.head}>
      <GivesMark mark={mark} size={14} strokeWidth={2} />
      {title}
    </GridListHeader>
    {arcanes.map((mod) => (
      <GridListItem key={mod.id} id={mod.id} textValue={mod.name} className={styles.row}>
        <ArcaneRow mod={mod} rank={maxRankOf(mod)} />
      </GridListItem>
    ))}
  </GridListSection>
);

/**
 * The weapon's arcanes that aren't on, as rows by what they give, with a search over them, under the
 * one in the slot (ABA-615). A click or Enter on one picks it, as Enter in the search does the first,
 * and closes the dialog, as Remove does.
 */
export const ArcaneDialog = (props: ArcaneDialogProps) => {
  const dialog = useArcaneDialog(props);
  return (
    <Dialog
      title={dialog.title}
      size="wide"
      isOpen={props.isOpen}
      onOpenChange={dialog.handleOpenChange}
      tools={
        <div className={styles.search}>
          <SearchField label="Search arcanes" {...dialog.search} autoFocus />
        </div>
      }
    >
      {dialog.inSlot !== undefined && (
        <InSlot equipped={dialog.inSlot} onRemove={dialog.handleRemove} />
      )}
      <GridList
        aria-label={dialog.title}
        layout="grid"
        className={styles.list}
        onAction={dialog.handleAction}
        renderEmptyState={() => (
          <EmptyState title={dialog.empty.title}>{dialog.empty.text}</EmptyState>
        )}
      >
        {dialog.groups.map((group) => (
          <Group key={group.mark} {...group} />
        ))}
      </GridList>
    </Dialog>
  );
};
