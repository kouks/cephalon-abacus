import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';
import { Button, GridList, GridListItem } from 'react-aria-components';

import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { Icon } from '@/ui/Icon/Icon';
import { SearchField } from '@/ui/SearchField/SearchField';
import { Stepper } from '@/ui/Stepper/Stepper';

import { badge } from '../ModSlot/ModSlot.css';
import { ModCard } from '../ModCard/ModCard';
import { type Pickable, rankFor } from '../pickable';
import type { SlotKind } from '../problems';
import * as styles from './ModPicker.css';
import { useModPicker } from './ModPicker.hooks';

export type ModPickerProps = {
  readonly weapon: Weapon;
  /** The kind of slot it fills: what it lists. */
  readonly kind: SlotKind;
  /** Every module there is to pick from: the library's and the user's. */
  readonly modules: readonly Module[];
  /** What the build has on already: left out of the list. */
  readonly equipped: readonly Module[];
  /** A mod picked by click or keyboard, at the rank chosen. A drag carries both to the slot. */
  readonly onPick: (modId: string, rank: number) => void;
  /** A mod right-clicked: into the first free slot of its kind. */
  readonly onEquip: (modId: string, rank: number) => void;
};

type ItemProps = Pickable & {
  readonly rank: number;
  readonly onEquip: ModPickerProps['onEquip'];
};

const Item = ({ mod, clash, rank, onEquip }: ItemProps) => (
  <GridListItem
    id={mod.id}
    textValue={mod.name}
    className={styles.item}
    onContextMenu={(event) => {
      event.preventDefault();
      onEquip(mod.id, rankFor(mod, rank));
    }}
  >
    <ModCard mod={mod} rank={rankFor(mod, rank)} isCollapsible />
    {/* Keyboard and screen reader users drag by this: Tab from its card reaches it. */}
    <Button slot="drag" className={styles.drag}>
      <Icon name="grip" />
    </Button>
    {clash !== undefined && (
      <>
        <span className={badge} aria-hidden="true">
          <Icon name="warning" />
        </span>
        <span className={styles.clash}>{clash}</span>
      </>
    )}
  </GridListItem>
);

/**
 * The mods that fit the weapon and the slot and aren't on yet, found by name. Enter or a click
 * picks one, a right-click puts it in the first free slot, and a pointer drags it to a slot. One
 * that something on excludes has a badge, and says why on hover and focus.
 */
export const ModPicker = (props: ModPickerProps) => {
  const picker = useModPicker(props);
  return (
    <div className={styles.picker}>
      <div className={styles.head}>
        <div className={styles.search}>
          <SearchField
            label={picker.searchLabel}
            value={picker.search}
            onChange={picker.handleSearch}
          />
        </div>
        <Stepper
          label="Rank"
          description="Or a mod's max, where that is lower"
          value={picker.rank}
          maxValue={picker.most}
          onChange={picker.handleRank}
        />
      </div>
      <GridList
        aria-label={picker.listLabel}
        layout="grid"
        className={styles.list}
        dragAndDropHooks={picker.dragAndDropHooks}
        onAction={picker.handleAction}
        renderEmptyState={() => <EmptyState title="Nothing fits">{picker.emptyText}</EmptyState>}
      >
        {picker.pickable.map((pickable) => (
          <Item key={pickable.mod.id} {...pickable} rank={picker.rank} onEquip={props.onEquip} />
        ))}
      </GridList>
    </div>
  );
};
