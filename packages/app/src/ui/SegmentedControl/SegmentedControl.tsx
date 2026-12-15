import { Fragment } from 'react';
import { ToggleButton, ToggleButtonGroup } from 'react-aria-components';

import { DamageText } from '@/damage/DamageText/DamageText';

import { groupHead } from '../Band.css';
import * as chips from '../Chips/Chips.css';
import * as tabs from '../Tabs/Tabs.css';
import * as styles from './SegmentedControl.css';
import { useSegmentedControl } from './SegmentedControl.hooks';

export type SegmentedControlProps = {
  /** What is chosen, for screen readers: "Hit zone". */
  readonly label: string;
  /**
   * A card's `detail` is its second line: "Run 57 · 3,363 DPS"; its `color`, a swatch before its
   * label; its `section`, a label before it that starts a group of cards: a shot's Ticks.
   */
  readonly options: readonly Option[];
  /** None, where it can be cleared. */
  readonly value: string | undefined;
  readonly onChange: (id: string) => void;
  /** Lets the chosen segment be pressed again to choose none: an Incarnon tier left empty. */
  readonly onClear?: () => void;
  /** Disables every segment, and says why beside them. */
  readonly disabledReason?: string;
  /** `vertical`: a list, one option a row, the arrows up and down between them. */
  readonly orientation?: 'horizontal' | 'vertical';
  /** `cards`: side by side in one frame, each its label in small capitals over its detail. */
  readonly variant?: 'segments' | 'cards';
  /** Cards with no frame of their own, as tall as the row they sit flush in: a dialog's pellets. */
  readonly isFlush?: boolean;
};

type Option = {
  readonly id: string;
  readonly label: string;
  readonly detail?: string;
  readonly color?: string;
  readonly section?: string;
  /** How many it holds, muted after a segment's label, as a tab's: "Vulnerability 2". */
  readonly count?: number;
};

/** A card: its label in small capitals over its detail, each marked where it names a damage type. */
const Card = ({ id, label, detail, color, section }: Option) => (
  <Fragment>
    {/* Screen readers skip it: the cards after it say as much. */}
    {section !== undefined && (
      <span className={groupHead} aria-hidden>
        {section}
      </span>
    )}
    <ToggleButton
      id={id}
      className={styles.card}
      aria-label={detail === undefined ? label : `${label}, ${detail}`}
    >
      <span className={styles.cardLabel}>
        {color !== undefined && (
          <span className={chips.swatch} style={{ background: color }} aria-hidden />
        )}
        <DamageText>{label}</DamageText>
      </span>
      {detail !== undefined && (
        <span className={styles.cardDetail}>
          <DamageText>{detail}</DamageText>
        </span>
      )}
    </ToggleButton>
  </Fragment>
);

/**
 * One of a few options, side by side, as a list or as cards: expected value or Monte Carlo, Body or
 * Head, the run to analyze.
 */
export const SegmentedControl = (props: SegmentedControlProps) => {
  const { group, groupClass, isCards, isVertical, reason, reasonId, pressKept } =
    useSegmentedControl(props);
  return (
    <div className={isVertical ? styles.list : styles.root} {...pressKept}>
      <ToggleButtonGroup className={groupClass} {...group}>
        {props.options.map((option) =>
          isCards ? (
            <Card key={option.id} {...option} />
          ) : (
            <ToggleButton key={option.id} id={option.id} className={styles.segment}>
              {option.count === undefined ? option.label : `${option.label} `}
              {option.count !== undefined && <span className={tabs.count}>{option.count}</span>}
            </ToggleButton>
          ),
        )}
      </ToggleButtonGroup>
      {reason !== undefined && (
        <span id={reasonId} className={styles.reason}>
          {reason}
        </span>
      )}
    </div>
  );
};
