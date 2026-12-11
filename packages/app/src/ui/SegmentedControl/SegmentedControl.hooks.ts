import { useId } from 'react';
import type { Key } from 'react-aria-components';

import type { SegmentedControlProps } from './SegmentedControl';
import * as styles from './SegmentedControl.css';

const groupClassOf = ({ orientation, variant, isFlush }: SegmentedControlProps) => {
  if (variant === 'cards') return isFlush === true ? styles.flushCards : styles.cards;
  return orientation === 'vertical' ? styles.column : styles.group;
};

/** One segment is chosen, or none where it clears; a disabled control names its reason beside it. */
export const useSegmentedControl = (props: SegmentedControlProps) => {
  const {
    label,
    value,
    onChange,
    onClear,
    disabledReason,
    orientation = 'horizontal',
    variant = 'segments',
  } = props;
  const reasonId = useId();
  const handleSelectionChange = (keys: Set<Key>) => {
    const [first] = keys;
    if (first === undefined) onClear?.();
    else onChange(String(first));
  };
  const isDisabled = disabledReason !== undefined;
  return {
    group: {
      'aria-label': label,
      selectionMode: 'single',
      disallowEmptySelection: onClear === undefined,
      selectedKeys: value === undefined ? [] : [value],
      onSelectionChange: handleSelectionChange,
      orientation,
      ...(isDisabled && { isDisabled, 'aria-describedby': reasonId }),
    } as const,
    groupClass: groupClassOf(props),
    isCards: variant === 'cards',
    isVertical: orientation === 'vertical',
    reason: disabledReason,
    reasonId,
  };
};
