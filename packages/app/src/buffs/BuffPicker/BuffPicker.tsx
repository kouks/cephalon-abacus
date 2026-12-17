import type { Module } from '@abacus/data/schema/module';
import type { Slot } from '@abacus/data/schema/weaponClass';

import { Checkbox, type CheckboxProps } from '@/ui/Checkbox/Checkbox';
import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { SearchField } from '@/ui/SearchField/SearchField';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';

import * as styles from './BuffPicker.css';
import { useBuffPicker } from './BuffPicker.hooks';

export type BuffPickerProps = {
  /** Every module there is: the library's and the user's. It lists the buffs and debuffs. */
  readonly modules: readonly Module[];
  /** The build's weapon's: it lists only what reaches it. */
  readonly slot: Slot;
  /** Its tags (`weaponTagsOf`): what a buff gives is what reaches it. */
  readonly tags?: ReadonlySet<string>;
  /** The ids of those in the fight: ticked. */
  readonly added: readonly string[];
  /** One ticked, to add it after the others, or unticked, to take it out. */
  readonly onChange: (moduleId: string, isAdded: boolean) => void;
};

type Row = {
  readonly label: string;
  readonly boxes: readonly (CheckboxProps & { readonly id: string })[];
};

/** A buff, or a choice of one, its members together, a rule down their side. */
const BuffRow = ({ label, boxes }: Row) => {
  const [only] = boxes;
  if (boxes.length === 1 && only !== undefined) return <Checkbox {...only} />;
  return (
    <div role="group" aria-label={label} className={styles.choice}>
      {boxes.map((box) => (
        <Checkbox key={box.id} {...box} />
      ))}
    </div>
  );
};

/**
 * Every ability, passive and debuff that reaches the weapon, a rail of their groups beside them,
 * each group a count of those in the fight; a checkbox each, saying what it gives, ticked while it is
 * in the fight. A search finds them by name in every group.
 */
export const BuffPicker = (props: BuffPickerProps) => {
  const picker = useBuffPicker(props);
  return (
    <div className={styles.picker}>
      <div className={styles.rail}>
        <SegmentedControl label="Groups" orientation="vertical" {...picker.rail} />
      </div>
      <div className={styles.list}>
        <div className={styles.search}>
          <SearchField
            label="Search buffs and debuffs"
            placeholder="Ability, blessing or debuff"
            value={picker.search}
            onChange={picker.handleSearch}
          />
        </div>
        <div className={styles.buffs}>
          {picker.sections.length === 0 && (
            <EmptyState title="Nothing found">{picker.emptyText}</EmptyState>
          )}
          {picker.sections.map((section) => (
            <div
              key={section.id}
              role="group"
              aria-labelledby={section.headingId}
              className={styles.section}
            >
              <span id={section.headingId} className={styles.heading}>
                {section.name}
              </span>
              {section.rows.map(({ key, ...row }) => (
                <BuffRow key={key} {...row} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
