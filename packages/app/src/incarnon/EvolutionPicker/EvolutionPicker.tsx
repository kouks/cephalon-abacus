import type { Weapon } from '@abacus/data/schema/weapon';

import { ruled, subhead } from '@/ui/Band.css';
import { Button } from '@/ui/Button/Button';
import * as fold from '@/ui/Fold.css';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';

import * as styles from './EvolutionPicker.css';
import { useEvolutionPicker } from './EvolutionPicker.hooks';

export type EvolutionPickerProps = {
  readonly weapon: Weapon;
  /** The build's evolution choices, by id, one a tier at most. */
  readonly evolutions: readonly string[];
  readonly onEvolutionsChange: (evolutions: readonly string[]) => void;
};

type Picker = ReturnType<typeof useEvolutionPicker>;

/** The form, tier I, then each tier's choices and what the chosen one does, a column each. */
const Tiers = ({ charge, tiers }: Picker) => (
  <ol className={`${ruled} ${styles.tiers}`}>
    <li className={styles.cell}>
      <span className={subhead}>I</span>
      <strong className={styles.form}>Incarnon form</strong>
      <span className={styles.does}>{charge}</span>
    </li>
    {tiers.map(({ key, numeral, control, does }) => (
      <li key={key} className={styles.cell}>
        <span className={subhead}>{numeral}</span>
        <SegmentedControl {...control} orientation="vertical" />
        <p className={styles.does}>{does}</p>
      </li>
    ))}
  </ol>
);

/**
 * An Incarnon weapon's evolutions, part of its build, folded under the mod picker as it is, the
 * button before its title opening it, and what is chosen beside it while folded. Open, a column
 * each for the form, tier I, and each tier from II, its choices and what the chosen one does;
 * pressing the chosen one again leaves the tier empty. A weapon without a form shows nothing.
 */
export const EvolutionPicker = (props: EvolutionPickerProps) => {
  const picker = useEvolutionPicker(props);
  if (picker.charge === undefined) return null;
  return (
    <section aria-labelledby={picker.headingId} className={styles.picker}>
      <div className={`${fold.head} ${styles.head}`}>
        <Button variant="ghost" {...picker.toggle} />
        <h3 id={picker.headingId} className={subhead}>
          Incarnon
        </h3>
        {!picker.isOpen && <span className={fold.summary}>{picker.summary}</span>}
      </div>
      {picker.isOpen && <Tiers {...picker} />}
    </section>
  );
};
