import { damagePartsOf } from '../damageIcons';
import { DamageTypeIcon } from '../DamageTypeIcon/DamageTypeIcon';
import * as styles from './DamageText.css';

export type DamageTextProps = { readonly children: string };

/** A line of text with each damage type and status it names marked as the game marks them. */
export const DamageText = ({ children }: DamageTextProps) =>
  damagePartsOf(children).map(({ text, type }, index) =>
    type === undefined ? (
      text
    ) : (
      <span key={index} className={styles.word}>
        <DamageTypeIcon type={type} />
        {text}
      </span>
    ),
  );
