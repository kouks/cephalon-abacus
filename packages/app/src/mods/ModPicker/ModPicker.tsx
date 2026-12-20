import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';
import { Button, GridList, GridListItem } from 'react-aria-components';

import { subhead } from '@/ui/Band.css';
import { Button as UiButton } from '@/ui/Button/Button';
import { EmptyState } from '@/ui/EmptyState/EmptyState';
import * as fold from '@/ui/Fold.css';
import { Icon } from '@/ui/Icon/Icon';
import { SearchField } from '@/ui/SearchField/SearchField';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';
import { Select } from '@/ui/Select/Select';

import { badge } from '../ModSlot/ModSlot.css';
import { ModCard } from '../ModCard/ModCard';
import { type ElementParts, maxRankOf, type ModFilter, type Pickable } from '../pickable';
import * as styles from './ModPicker.css';
import { useModPicker } from './ModPicker.hooks';

export type ModPickerProps = {
  readonly weapon: Weapon;
  /** Every module there is to pick from: the library's and the user's. */
  readonly modules: readonly Module[];
  /** What the build has on already: left out of the list. */
  readonly equipped: readonly Module[];
  /** Each combined element's parts, so a search for one finds the other: toxin finds viral. */
  readonly parts?: ElementParts;
  /** Damage mods or exilus mods alone, as the slot pressed sets it. Absent: both. */
  readonly filter: ModFilter | undefined;
  readonly onFilterChange: (filter: ModFilter | undefined) => void;
  /** A mod picked by click or keyboard, at its max rank. A drag carries both to the slot. */
  readonly onPick: (modId: string, rank: number) => void;
  /** A mod right-clicked: into the first free slot that takes it. */
  readonly onEquip: (modId: string, rank: number) => void;
  /** Whether it shows its list, or only a button that opens it: its section opens it too. */
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
};

type ItemProps = Pickable & Pick<ModPickerProps, 'onEquip'> & { readonly isDragged: boolean };

const Item = ({ mod, clash, onEquip, isDragged }: ItemProps) => (
  <GridListItem
    id={mod.id}
    textValue={mod.name}
    className={styles.item}
    onContextMenu={(event) => {
      event.preventDefault();
      onEquip(mod.id, maxRankOf(mod));
    }}
  >
    <ModCard mod={mod} isCollapsible isDragged={isDragged}>
      {clash !== undefined && (
        <>
          <span className={badge} aria-hidden="true">
            <Icon name="warning" />
          </span>
          <span className={styles.clash}>{clash}</span>
        </>
      )}
    </ModCard>
    {/* Keyboard and screen reader users drag by this: Tab from its card reaches it. */}
    <Button slot="drag" className={styles.drag}>
      <Icon name="grip" />
    </Button>
  </GridListItem>
);

type HeadProps = ReturnType<typeof useModPicker>;

/** Its chevron and title, as a section's, the same folded or open. */
const Title = ({ toggle }: Pick<HeadProps, 'toggle'>) => (
  <div className={`${fold.head} ${styles.title}`}>
    <UiButton variant="ghost" {...toggle} />
    <h3 className={subhead}>Mods</h3>
  </div>
);

const Head = (picker: HeadProps) => (
  <div className={styles.head}>
    <Title toggle={picker.toggle} />
    <div className={styles.search} data-tutorial="mod-search">
      <SearchField
        label={picker.searchLabel}
        value={picker.search}
        onChange={picker.handleSearch}
      />
    </div>
    <div className={styles.polarity}>
      <Select
        label="Polarity"
        isLabelHidden
        options={picker.polarityOptions}
        value={picker.polarity}
        onChange={picker.handlePolarity}
      />
    </div>
    <SegmentedControl
      label="Kind of mod"
      options={picker.filterOptions}
      value={picker.filter}
      onChange={picker.handleFilter}
      onClear={picker.handleFilterClear}
    />
    <SegmentedControl
      label="Sort by"
      options={picker.orderOptions}
      value={picker.order}
      onChange={picker.handleOrder}
    />
  </div>
);

const List = ({ onEquip, ...picker }: HeadProps & Pick<ModPickerProps, 'onEquip'>) => (
  <GridList
    ref={picker.listRef}
    aria-label={picker.listLabel}
    layout="grid"
    className={styles.list}
    dragAndDropHooks={picker.dragAndDropHooks}
    onAction={picker.handleAction}
    renderEmptyState={() => <EmptyState title="Nothing fits">{picker.emptyText}</EmptyState>}
  >
    {picker.pickable.map((pickable) => (
      <Item
        key={pickable.mod.id}
        {...pickable}
        onEquip={onEquip}
        isDragged={picker.dragged === pickable.mod.id}
      />
    ))}
  </GridList>
);

/**
 * The mods that fit the weapon and aren't on yet, damage or exilus or both, found by name or what
 * they do, of one polarity or any, by name or drain. Enter or a click picks one, a right-click puts
 * it in the first free slot, a pointer drags it to a slot; one that something on excludes says why.
 * A wheel scrolls it sideways, and the button before its title folds it to its head.
 */
export const ModPicker = (props: ModPickerProps) => {
  const picker = useModPicker(props);
  return (
    <div className={styles.picker}>
      {picker.isOpen ? <Head {...picker} /> : <Title toggle={picker.toggle} />}
      {picker.isOpen && <List {...picker} onEquip={props.onEquip} />}
    </div>
  );
};
