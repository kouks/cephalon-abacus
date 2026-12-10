import { Button } from '@/ui/Button/Button';
import { Checkbox } from '@/ui/Checkbox/Checkbox';
import { NumberField } from '@/ui/NumberField/NumberField';
import { Select } from '@/ui/Select/Select';
import { Stepper } from '@/ui/Stepper/Stepper';

import type { EnemyContext } from '../enemyFields';
import * as styles from './EnemyFields.css';
import { useEnemyFields } from './EnemyFields.hooks';

export type EnemyFieldsProps = EnemyContext;

/**
 * The enemy as the fight starts: its level, the statuses on it, the layers that just broke, and the
 * mission modifiers on it.
 */
export const EnemyFields = (props: EnemyFieldsProps) => {
  const { level, statuses, broken, modifiers } = useEnemyFields(props);
  return (
    <div className={styles.fields}>
      <NumberField {...level} />
      {statuses.steppers.map(({ id, remove, ...stepper }) => (
        <div key={id} className={styles.status}>
          <Stepper {...stepper} />
          <Button variant="ghost" icon="close" {...remove} />
        </div>
      ))}
      <Select {...statuses.add} />
      {broken.map(({ id, ...checkbox }) => (
        <Checkbox key={id} {...checkbox} />
      ))}
      {modifiers.rows.length > 0 && (
        <ul aria-label="Modifiers" className={styles.list}>
          {modifiers.rows.map(({ id, label, description, remove }) => (
            <li key={id} className={styles.modifier}>
              <span className={styles.text}>
                {label}
                <span className={styles.note}>{description}</span>
              </span>
              <Button variant="ghost" icon="close" {...remove} />
            </li>
          ))}
        </ul>
      )}
      <Select {...modifiers.add} />
    </div>
  );
};
