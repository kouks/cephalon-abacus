import type { Role } from '@abacus/data/schema/enemy';

import { ROLE_PATHS } from '../roles';
import * as styles from './RoleMark.css';

export type RoleMarkProps = { readonly role: Role };

/** An enemy's role as a small mark, as on the group's map: what it means is said in text beside it. */
export const RoleMark = ({ role }: RoleMarkProps) => (
  <svg className={styles.mark} viewBox="-6 -6 12 12" aria-hidden="true">
    <path className={styles.roles[role]} d={ROLE_PATHS[role]} />
  </svg>
);
