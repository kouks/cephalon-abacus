import type { Module } from '@abacus/data/schema/module';

import { DamageText } from '@/damage/DamageText/DamageText';

import * as face from '../ArcaneFace/ArcaneFace.css';
import { ArcaneHexagon } from '../ArcaneHexagon/ArcaneHexagon';
import { linesAt, triggersApart } from '../cardLines';
import { materialOf } from '../cards';
import * as styles from './ArcaneRow.css';

export type ArcaneRowProps = {
  readonly mod: Module;
  readonly rank: number;
};

/** An arcane as a row of a list (ABA-615): its hexagon, and beside it its name and its card's text. */
export const ArcaneRow = ({ mod, rank }: ArcaneRowProps) => (
  <span className={styles.rows[materialOf(mod)]}>
    <ArcaneHexagon mod={mod} rank={rank} />
    <span className={styles.text}>
      <span className={styles.name}>{mod.name}</span>
      {triggersApart(linesAt(mod, rank)).map(({ text, isTrigger }, index) => (
        <span key={index} className={isTrigger ? face.trigger : face.line}>
          <DamageText>{text}</DamageText>
        </span>
      ))}
    </span>
  </span>
);
