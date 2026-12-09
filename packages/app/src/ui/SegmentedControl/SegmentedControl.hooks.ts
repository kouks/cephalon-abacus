import { useId } from 'react';
import type { Key } from 'react-aria-components';

import type { SegmentedControlProps } from './SegmentedControl';

/** One segment is always chosen; a disabled control names its reason beside it. */
export const useSegmentedControl = ({
  label,
  value,
  onChange,
  disabledReason,
}: SegmentedControlProps) => {
  const reasonId = useId();
  const handleSelectionChange = (keys: Set<Key>) => {
    const [first] = keys;
    if (first !== undefined) onChange(String(first));
  };
  const isDisabled = disabledReason !== undefined;
  return {
    group: {
      'aria-label': label,
      selectionMode: 'single',
      disallowEmptySelection: true,
      selectedKeys: [value],
      onSelectionChange: handleSelectionChange,
      ...(isDisabled && { isDisabled, 'aria-describedby': reasonId }),
    } as const,
    reason: disabledReason,
    reasonId,
  };
};
