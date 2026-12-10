import { DAMAGE_ICONS } from '../damageIcons';
import * as styles from './DamageTypeIcon.css';

export type DamageTypeIconProps = {
  /** Its damage type's id: heat. One without a mark (finisher) draws nothing. */
  readonly type: string;
};

/** A damage type's mark as the game draws it, beside its name, so screen readers skip it. */
export const DamageTypeIcon = ({ type }: DamageTypeIconProps) => {
  const src = DAMAGE_ICONS[type];
  return src === undefined ? null : <img src={src} alt="" className={styles.icon} />;
};
