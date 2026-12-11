import { ToggleButton, ToggleButtonGroup } from 'react-aria-components';

import * as chips from '../Chips/Chips.css';
import * as styles from './SegmentedControl.css';
import { useSegmentedControl } from './SegmentedControl.hooks';

export type SegmentedControlProps = {
  /** What is chosen, for screen readers: "Hit zone". */
  readonly label: string;
  /** A card's `detail` is its second line: "Run 57 · 3,363 DPS"; its `color`, a swatch before its label. */
  readonly options: readonly {
    readonly id: string;
    readonly label: string;
    readonly detail?: string;
    readonly color?: string;
  }[];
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

/**
 * One of a few options, side by side, as a list or as cards: expected value or Monte Carlo, Body or
 * Head, the run to analyze.
 */
export const SegmentedControl = (props: SegmentedControlProps) => {
  const { group, groupClass, isCards, isVertical, reason, reasonId } = useSegmentedControl(props);
  return (
    <div className={isVertical ? styles.list : styles.root}>
      <ToggleButtonGroup className={groupClass} {...group}>
        {props.options.map(({ id, label, detail, color }) =>
          isCards ? (
            <ToggleButton
              key={id}
              id={id}
              className={styles.card}
              aria-label={detail === undefined ? label : `${label}, ${detail}`}
            >
              <span className={styles.cardLabel}>
                {color !== undefined && (
                  <span className={chips.swatch} style={{ background: color }} aria-hidden />
                )}
                {label}
              </span>
              {detail !== undefined && <span className={styles.cardDetail}>{detail}</span>}
            </ToggleButton>
          ) : (
            <ToggleButton key={id} id={id} className={styles.segment}>
              {label}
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
