import type { Module } from '@abacus/data/schema/module';

import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { OptionList } from '@/ui/OptionList/OptionList';
import { SearchField } from '@/ui/SearchField/SearchField';

import * as styles from './BuffPicker.css';
import { useBuffPicker } from './BuffPicker.hooks';

export type BuffPickerProps = {
  /** Every module there is: the library's and the user's. It lists the buffs and debuffs. */
  readonly modules: readonly Module[];
  /** The ids of those in the fight already: left out. */
  readonly added: readonly string[];
  readonly onPick: (moduleId: string) => void;
};

/**
 * The abilities, blessings, Warframe arcanes and debuffs the player can add to a fight, found by
 * name, in sections. Enter or a click adds one.
 */
export const BuffPicker = (props: BuffPickerProps) => {
  const picker = useBuffPicker(props);
  return (
    <div className={styles.picker}>
      <SearchField
        label="Search buffs and debuffs"
        placeholder="Ability, arcane or debuff"
        value={picker.search}
        onChange={picker.handleSearch}
      />
      {picker.options.length === 0 ? (
        <EmptyState title="Nothing to add">{picker.emptyText}</EmptyState>
      ) : (
        <div className={styles.list}>
          <OptionList label="Buffs and debuffs" options={picker.options} onAction={props.onPick} />
        </div>
      )}
    </div>
  );
};
