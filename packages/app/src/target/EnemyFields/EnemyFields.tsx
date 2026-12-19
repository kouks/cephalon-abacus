import { Button } from '@/ui/Button/Button';
import { Checkbox } from '@/ui/Checkbox/Checkbox';
import { NumberField } from '@/ui/NumberField/NumberField';
import { Select } from '@/ui/Select/Select';
import { Stepper } from '@/ui/Stepper/Stepper';

import type { EnemyContext } from '../enemyFields';
import * as styles from './EnemyFields.css';
import { useEnemyFields } from './EnemyFields.hooks';

export type EnemyFieldsProps = EnemyContext;

type Fields = ReturnType<typeof useEnemyFields>;

/** Each status on the enemy, and a Select that adds one. */
const Statuses = ({ steppers, add }: Fields['statuses']) => (
  <>
    {steppers.map(({ id, remove, ...stepper }) => (
      <div key={id} className={styles.status}>
        <Stepper {...stepper} />
        <Button variant="ghost" icon="close" {...remove} />
      </div>
    ))}
    <Select {...add} />
  </>
);

/** Each mission modifier on the enemy with what it does, and a Select that adds one. */
const Modifiers = ({ rows, add }: Fields['modifiers']) => (
  <>
    {rows.length > 0 && (
      <ul aria-label="Modifiers" className={styles.list}>
        {rows.map(({ id, label, description, remove }) => (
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
    <Select {...add} />
  </>
);

/**
 * The enemy as the fight starts: its level, the statuses on it, the layers that just broke, and the
 * mission modifiers on it. For a battle group, whose level is with its map, the modifiers and then
 * the statuses that are on all of them.
 */
export const EnemyFields = (props: EnemyFieldsProps) => {
  const { level, statuses, broken, modifiers } = useEnemyFields(props);
  if (props.scenario.group !== undefined) {
    return (
      <div className={styles.fields}>
        <Modifiers {...modifiers} />
        <Statuses {...statuses} />
      </div>
    );
  }
  return (
    <div className={styles.fields}>
      <NumberField {...level} />
      <Statuses {...statuses} />
      {broken.map(({ id, ...checkbox }) => (
        <Checkbox key={id} {...checkbox} />
      ))}
      <Modifiers {...modifiers} />
    </div>
  );
};
