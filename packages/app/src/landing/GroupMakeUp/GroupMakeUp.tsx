import { RoleMark } from '@/target/RoleMark/RoleMark';

import type { FeaturedGroup } from '../featuredBuilds';
import * as styles from './GroupMakeUp.css';

export type GroupMakeUpProps = Pick<FeaturedGroup, 'makeUp'>;

/** A battle group's enemies by role, each with its mark on the build screen's map (ABA-611). */
export const GroupMakeUp = ({ makeUp }: GroupMakeUpProps) => (
  <ul aria-label="The group" className={styles.makeUp}>
    {makeUp.map(({ role, words }) => (
      <li key={role} className={styles.role}>
        <RoleMark role={role} />
        {words}
      </li>
    ))}
  </ul>
);
