import { useId } from 'react';
import type { Key } from 'react-aria-components';

import type { SegmentedControlProps } from './SegmentedControl';
import * as styles from './SegmentedControl.css';

const groupClassOf = (isVertical: boolean, isCards: boolean) => {
  if (isCards) return styles.cards;
  return isVertical ? styles.column : styles.group;
};

/** One segment is chosen, or none where it clears; a disabled control names its reason beside it. */
export const useSegmentedControl = ({
  label,
  value,
  onChange,
  onClear,
  disabledReason,
  orientation = 'horizontal',
  variant = 'segments',
}: SegmentedControlProps) => {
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
    groupClass: groupClassOf(orientation === 'vertical', variant === 'cards'),
    isCards: variant === 'cards',
    isVertical: orientation === 'vertical',
    reason: disabledReason,
    reasonId,
  };
};
