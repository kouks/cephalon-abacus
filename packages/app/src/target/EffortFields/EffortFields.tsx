import { NumberField } from '@/ui/NumberField/NumberField';
import { Select } from '@/ui/Select/Select';

import type { EnemyContext } from '../enemyFields';
import * as styles from './EffortFields.css';
import { useEffortFields } from './EffortFields.hooks';

export type EffortFieldsProps = EnemyContext;

/**
 * Where the build's shots go: the share on the head and the part that is, how far they miss by,
 * and how far off the enemy stands. Kills elsewhere and the fight's length are combat's.
 */
export const EffortFields = (props: EffortFieldsProps) => {
  const { head, part, missBy, distance } = useEffortFields(props);
  return (
    <div className={styles.fields}>
      <NumberField {...head} />
      {part !== undefined && <Select {...part} />}
      <NumberField {...missBy} />
      <NumberField {...distance} />
    </div>
  );
};
