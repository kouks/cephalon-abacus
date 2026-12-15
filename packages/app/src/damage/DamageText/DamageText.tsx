import { ShortNumber } from '@/graphs/ShortNumber/ShortNumber';

import { damagePartsOf } from '../damageIcons';
import { DamageTypeIcon } from '../DamageTypeIcon/DamageTypeIcon';
import * as styles from './DamageText.css';

export type DamageTextProps = { readonly children: string };

/**
 * A line of text with each damage type and status it names marked as the game marks them, and the
 * unit of a short number (12.35M) muted.
 */
export const DamageText = ({ children }: DamageTextProps) =>
  damagePartsOf(children).map(({ text, type }, index) =>
    type === undefined ? (
      <ShortNumber key={index}>{text}</ShortNumber>
    ) : (
      <span key={index} className={styles.word}>
        <DamageTypeIcon type={type} />
        {text}
      </span>
    ),
  );
