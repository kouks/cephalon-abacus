import { ToggleButton, ToggleButtonGroup } from 'react-aria-components';

import * as styles from './SegmentedControl.css';
import { useSegmentedControl } from './SegmentedControl.hooks';

export type SegmentedControlProps = {
  /** What is chosen, for screen readers: "Hit zone". */
  readonly label: string;
  readonly options: readonly { readonly id: string; readonly label: string }[];
  /** None, where it can be cleared. */
  readonly value: string | undefined;
  readonly onChange: (id: string) => void;
  /** Lets the chosen segment be pressed again to choose none: an Incarnon tier left empty. */
  readonly onClear?: () => void;
  /** Disables every segment, and says why beside them. */
  readonly disabledReason?: string;
  /** `vertical`: a list, one option a row, the arrows up and down between them. */
  readonly orientation?: 'horizontal' | 'vertical';
};

/** One of a few options, side by side or a list: expected value or Monte Carlo, Body or Head. */
export const SegmentedControl = (props: SegmentedControlProps) => {
  const { group, isVertical, reason, reasonId } = useSegmentedControl(props);
  return (
    <div className={isVertical ? styles.list : styles.root}>
      <ToggleButtonGroup className={isVertical ? styles.column : styles.group} {...group}>
        {props.options.map((option) => (
          <ToggleButton key={option.id} id={option.id} className={styles.segment}>
            {option.label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      {reason !== undefined && (
        <span id={reasonId} className={styles.reason}>
          {reason}
        </span>
      )}
    </div>
  );
};
