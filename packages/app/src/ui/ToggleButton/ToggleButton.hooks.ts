import { useState } from 'react';

import type { ToggleButtonProps } from './ToggleButton';

/** Like a button's: disabled, it stays focusable, and a press shows its reason. */
export const useToggleButton = ({ isSelected, onChange, disabledReason }: ToggleButtonProps) => {
  const [isTipOpen, setTipOpen] = useState(false);
  const isDisabled = disabledReason !== undefined;
  const handleChange = (next: boolean) => {
    if (isDisabled) setTipOpen(true);
    else onChange(next);
  };
  return {
    toggle: { isSelected, onChange: handleChange, ...(isDisabled && { 'aria-disabled': true }) },
    reason: disabledReason,
    isTipOpen,
    handleTipChange: setTipOpen,
  };
};
