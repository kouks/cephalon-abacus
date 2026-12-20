import type { Module } from '@abacus/data/schema/module';

import { DamageText } from '@/damage/DamageText/DamageText';

import { ArcaneHexagon } from '../ArcaneHexagon/ArcaneHexagon';
import * as fold from '../CardFold.css';
import { Marks } from '../Marks/Marks';
import * as styles from './ArcaneFace.css';
import { useArcaneFace } from './ArcaneFace.hooks';

export type ArcaneFaceProps = {
  readonly mod: Module;
  readonly rank: number;
};

/**
 * What an arcane's card shows over its gain (ABA-237): its hexagon, its rank under it, its name, and,
 * folded away while the card is collapsed, what sets it off and what it does.
 */
export const ArcaneFace = ({ mod, rank }: ArcaneFaceProps) => {
  const { pips, rankLabel, lines } = useArcaneFace(mod, rank);
  return (
    <span className={styles.face}>
      <ArcaneHexagon mod={mod} rank={rank} />
      <Marks marks={pips} label={rankLabel} kind="arcane" />
      <span className={styles.name}>{mod.name}</span>
      <span className={fold.more}>
        <span className={fold.moreInner}>
          <span className={styles.text}>
            {lines.map(({ text, isTrigger }, index) => (
              <span key={index} className={isTrigger ? styles.trigger : styles.line}>
                <DamageText>{text}</DamageText>
              </span>
            ))}
          </span>
        </span>
      </span>
    </span>
  );
};
