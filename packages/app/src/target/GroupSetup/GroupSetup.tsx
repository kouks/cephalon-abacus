import type { GroupLayout } from '@abacus/engine';

import * as control from '@/ui/Control.css';
import { NumberField } from '@/ui/NumberField/NumberField';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';

import { EnemyFields } from '../EnemyFields/EnemyFields';
import type { GroupContext } from '../group';
import { GroupMap } from '../GroupMap/GroupMap';
import * as styles from './GroupSetup.css';
import { useGroupSetup } from './GroupSetup.hooks';

export type GroupSetupProps = GroupContext & {
  /** Where its enemies stand, from the engine. Absent: its roster doesn't add up yet. */
  readonly layout?: GroupLayout;
};

/**
 * A battle group as the fight starts: its map, the level and distance its enemies share, how the
 * next target is picked, and the modifiers and statuses on them all.
 */
export const GroupSetup = (props: GroupSetupProps) => {
  const { map, level, distance, targeting, rule, retarget, radius } = useGroupSetup(props);
  const { scenario, library, onChange } = props;
  return (
    <div className={styles.setup}>
      {map === undefined ? (
        <p className={styles.noMap}>No layout until the group adds up</p>
      ) : (
        <GroupMap {...map} />
      )}
      <div className={styles.pair}>
        <NumberField {...level} />
        {distance !== undefined && <NumberField {...distance} />}
      </div>
      <div className={control.field}>
        {/* The control says its own name to screen readers. */}
        <span aria-hidden="true" className={control.label}>
          {targeting.label}
        </span>
        <SegmentedControl {...targeting} />
        <span className={control.description}>{rule}</span>
      </div>
      <div className={styles.pair}>
        <NumberField {...retarget} />
        {radius !== undefined && <NumberField {...radius} />}
      </div>
      <EnemyFields scenario={scenario} library={library} onChange={onChange} />
    </div>
  );
};
