import type { Weapon } from '@abacus/data/schema/weapon';

import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { Panel } from '@/ui/Panel/Panel';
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
 * An Incarnon weapon's form, tier I, and a choice in each tier from II, with what it does. Pressing
 * the chosen one again leaves the tier empty. A switch says whether the fight uses the form.
 */
export const EvolutionPicker = (props: EvolutionPickerProps) => {
  const picker = useEvolutionPicker(props);
  return (
    <Panel title="Incarnon" actions={<Switch {...picker.form} />}>
      {picker.charge === undefined ? (
        <EmptyState title="No Incarnon form">{picker.emptyText}</EmptyState>
      ) : (
        <ol className={styles.tiers}>
          <li className={styles.tier}>
            <span className={styles.numeral}>I</span>
            <p className={styles.body}>
              <strong className={styles.form}>Incarnon form</strong>
              <span className={styles.does}>{picker.charge}</span>
            </p>
          </li>
          {picker.tiers.map(({ key, numeral, control, does }) => (
            <li key={key} className={styles.tier}>
              <span className={styles.numeral}>{numeral}</span>
              <div className={styles.body}>
                <SegmentedControl {...control} />
                <p className={styles.does}>{does}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
};
