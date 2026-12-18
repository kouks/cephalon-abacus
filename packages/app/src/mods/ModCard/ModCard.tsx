import type { Module } from '@abacus/data/schema/module';
import type { ReactNode } from 'react';

import { DamageText } from '@/damage/DamageText/DamageText';
import * as control from '@/ui/Control.css';

import type { SetWorn } from '../cards';
import type { Fit } from '../drain';
import { PolarityIcon } from '../PolarityIcon/PolarityIcon';
import { RankStep } from '../RankStep/RankStep';
import * as fold from '../CardFold.css';
import * as frame from '../CardFrame.css';
import * as styles from './ModCard.css';
import { useModCard } from './ModCard.hooks';

export type ModCardProps = {
  readonly mod: Module;
  /** Absent: its max rank. */
  readonly rank?: number;
  /** What it drains in its slot. Absent: at its rank, in no slot. */
  readonly drain?: number;
  /** How its slot's polarity met its own. */
  readonly fit?: Fit;
  /** Its set's pieces, how many are equipped, and the set's boost, which its numbers show. */
  readonly set?: SetWorn;
  /** What it adds to the expected fight's DPS, formatted: "+12.4%" (ABA-462). */
  readonly gain?: string;
  /** Its build's gains are being fought: the gain fades out and in, "…" where it has none yet. */
  readonly isGainPending?: boolean;
  /**
   * Collapsed to its name, drain, gain and rank, as the game lists mods, and whole on hover or focus,
   * over its neighbours. A phone, which can't hover, shows it whole.
   */
  readonly isCollapsible?: boolean;
  /** Its rank down or up by its − and +: a slot's card has them. */
  readonly onRankChange?: (rank: number) => void;
  /** What pressing the card does: a slot's button, stretched over it under the − and +. */
  readonly press?: ReactNode;
  /** Being dragged: collapsed and still, whatever the pointer does. */
  readonly isDragged?: boolean;
  /** What sits on its corners and foot, moving with it as it opens: a badge, a slot's polarity. */
  readonly children?: ReactNode;
};

type Card = ReturnType<typeof useModCard>;

const Drain = ({ card, mod }: { readonly card: Card; readonly mod: Module }) => (
  <span className={styles.drains[card.fit]}>
    <span className={control.hidden}>Drain </span>
    {card.drain}
    <span className={control.hidden}>{card.drainNote}</span>
    {mod.polarity !== undefined && <PolarityIcon polarity={mod.polarity} />}
  </span>
);

const MARK = {
  dot: { on: styles.dotOn, off: styles.dot },
  pip: { on: styles.pipOn, off: styles.pip },
};

const Marks = ({
  marks,
  label,
  size,
}: {
  readonly marks: readonly boolean[];
  readonly label: string;
  readonly size: 'dot' | 'pip';
}) => (
  <span className={size === 'dot' ? styles.marks : styles.pips} role="img" aria-label={label}>
    {marks.map((isOn, index) => (
      <span key={index} className={isOn ? MARK[size].on : MARK[size].off} />
    ))}
  </span>
);

const Gain = ({ gain, card }: { readonly gain: string | undefined; readonly card: Card }) =>
  card.gainClass === undefined ? null : (
    <span className={card.gainClass}>
      <span className={styles.gainLabel}>DPS</span>
      <span className={styles.gainValue}>
        {gain ?? <span aria-hidden>…</span>}
        <span className={control.hidden}>{card.gainNote}</span>
      </span>
    </span>
  );

/**
 * A mod as the game shows it: its material, name, drain and polarity in the corner, its text,
 * its set's pieces, what it adds, and its rank as pips. All spans, so it can sit in a button.
 */
/** Its set and what it does: folded away while it is collapsed. */
const Description = (card: Card) => (
  <span className={fold.more}>
    <span className={fold.moreInner}>
      <span className={styles.body}>
        {card.setLabel !== undefined && (
          <Marks marks={card.setDots} label={card.setLabel} size="dot" />
        )}
        {card.lines.map((line, index) => (
          <span key={index} className={card.isLong ? styles.longLine : styles.line}>
            <DamageText>{line}</DamageText>
          </span>
        ))}
      </span>
    </span>
  </span>
);

export const ModCard = (props: ModCardProps) => {
  const card = useModCard(props);
  return (
    <span
      className={card.frame}
      style={card.frameStyle}
      data-dragged={props.isDragged === true || undefined}
    >
      <span
        className={`${styles.materials[card.material]} ${frame.leaning}`}
        onPointerMove={card.handlePointerMove}
        onPointerLeave={card.handlePointerLeave}
      >
        <span className={styles.head}>
          <span className={`${styles.name} ${fold.clamped}`}>{props.mod.name}</span>
          {card.drain !== undefined && <Drain card={card} mod={props.mod} />}
        </span>
        <span className={styles.spacer} />
        <Description {...card} />
        <Gain gain={props.gain} card={card} />
        <Marks marks={card.pips} label={card.rankLabel} size="pip" />
        {props.press}
        {props.onRankChange !== undefined && (
          <RankStep
            name={props.mod.name}
            rank={card.rank}
            max={card.most}
            onChange={props.onRankChange}
          />
        )}
        {props.children}
      </span>
    </span>
  );
};
