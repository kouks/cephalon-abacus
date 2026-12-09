import { Checkbox } from '@/ui/Checkbox/Checkbox';
import { Chips } from '@/ui/Chips/Chips';
import { NumberField } from '@/ui/NumberField/NumberField';
import { Select } from '@/ui/Select/Select';
import { Stepper } from '@/ui/Stepper/Stepper';

import type { EnemyContext } from '../enemyFields';
import * as styles from './EnemyFields.css';
import { useEnemyFields } from './EnemyFields.hooks';

export type EnemyFieldsProps = EnemyContext;

/**
 * The enemy as the fight starts: its level and Steel Path, the statuses on it, the layers that just
 * broke, and the mission modifiers on it.
 */
export const EnemyFields = (props: EnemyFieldsProps) => {
  const { level, statuses, broken, modifiers } = useEnemyFields(props);
  return (
    <div className={styles.fields}>
      <div className={styles.row}>
        <NumberField {...level.level} />
        <Checkbox {...level.steelPath} />
      </div>
      {statuses.steppers.map(({ id, ...stepper }) => (
        <Stepper key={id} {...stepper} />
      ))}
      <Select key={statuses.steppers.length} {...statuses.add} />
      {broken.map(({ id, ...checkbox }) => (
        <Checkbox key={id} {...checkbox} />
      ))}
      {modifiers.chips.items.length > 0 && <Chips {...modifiers.chips} />}
      <Select key={modifiers.chips.items.length} {...modifiers.add} />
    </div>
  );
};
