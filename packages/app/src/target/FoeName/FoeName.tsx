import type { RoleMarkProps } from '../RoleMark/RoleMark';
import { RoleMark } from '../RoleMark/RoleMark';
import * as styles from './FoeName.css';

export type FoeNameProps = RoleMarkProps & {
  /** "Kuva Lancer 3". */
  readonly name: string;
};

/** One enemy of a battle group: its role's mark, hollow where it was never the target, and its name. */
export const FoeName = ({ name, ...mark }: FoeNameProps) => (
  <span className={styles.foe}>
    <RoleMark {...mark} />
    {name}
  </span>
);
