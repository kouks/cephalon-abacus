import type { Weapon } from '@abacus/data/schema/weapon';

import { ruled, subhead } from '@/ui/Band.css';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';
import { Switch } from '@/ui/Switch/Switch';

import * as styles from './EvolutionPicker.css';
import { useEvolutionPicker } from './EvolutionPicker.hooks';

export type EvolutionPickerProps = {
  readonly weapon: Weapon;
  /** The build's evolution choices, by id, one a tier at most. */
  readonly evolutions: readonly string[];
  /** The build's `incarnonForm`: the fight swaps to the form whenever it can. */
  readonly isFormUsed: boolean;
  readonly onEvolutionsChange: (evolutions: readonly string[]) => void;
  readonly onFormChange: (isUsed: boolean) => void;
};

/**
 * An Incarnon weapon's form, tier I, and a choice in each tier from II, with what it does, a column
 * each. Pressing the chosen one again leaves the tier empty. A switch says whether the fight uses
 * the form. A weapon without a form shows nothing.
 */
export const EvolutionPicker = (props: EvolutionPickerProps) => {
  const picker = useEvolutionPicker(props);
  if (picker.charge === undefined) return null;
  return (
    <section aria-labelledby={picker.headingId} className={`${ruled} ${styles.picker}`}>
      <div className={styles.cell}>
        <h3 id={picker.headingId} className={subhead}>
          Incarnon
        </h3>
        <Switch {...picker.form} />
      </div>
      <ol className={`${ruled} ${styles.tiers}`}>
        <li className={styles.cell}>
          <span className={subhead}>I</span>
          <strong className={styles.form}>Incarnon form</strong>
          <span className={styles.does}>{picker.charge}</span>
        </li>
        {picker.tiers.map(({ key, numeral, control, does }) => (
          <li key={key} className={styles.cell}>
            <span className={subhead}>{numeral}</span>
            <SegmentedControl {...control} orientation="vertical" />
            <p className={styles.does}>{does}</p>
          </li>
        ))}
      </ol>
    </section>
  );
};
