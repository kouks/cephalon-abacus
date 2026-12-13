import type { Module } from '@abacus/data/schema/module';

import { Checkbox } from '@/ui/Checkbox/Checkbox';
import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { SearchField } from '@/ui/SearchField/SearchField';

import * as styles from './BuffPicker.css';
import { useBuffPicker } from './BuffPicker.hooks';

export type BuffPickerProps = {
  /** Every module there is: the library's and the user's. It lists the buffs and debuffs. */
  readonly modules: readonly Module[];
  /** The ids of those in the fight: ticked. */
  readonly added: readonly string[];
  /** One ticked, to add it after the others, or unticked, to take it out. */
  readonly onChange: (moduleId: string, isAdded: boolean) => void;
};

/**
 * Every ability, blessing and debuff the player can put in a fight, found by name, in sections, a
 * checkbox each, ticked while it is in the fight.
 */
export const BuffPicker = (props: BuffPickerProps) => {
  const picker = useBuffPicker(props);
  return (
    <div className={styles.picker}>
      <SearchField
        label="Search buffs and debuffs"
        placeholder="Ability, blessing or debuff"
        value={picker.search}
        onChange={picker.handleSearch}
      />
      {picker.sections.length === 0 && (
        <EmptyState title="Nothing found">{picker.emptyText}</EmptyState>
      )}
      {picker.sections.map((section) => (
        <div key={section.id} role="group" aria-labelledby={section.id} className={styles.section}>
          <span id={section.id} className={styles.heading}>
            {section.name}
          </span>
          <div className={styles.boxes}>
            {section.options.map((option) => (
              <Checkbox key={option.id} {...option} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
