import { useState } from 'react';

import { defined } from '../props';
import { button } from './Button.css';
import type { ButtonProps } from './Button';

const tipOf = ({ disabledReason, label }: ButtonProps) => {
  if (disabledReason === undefined) return label;
  return label === undefined ? disabledReason : `${label}: ${disabledReason}`;
};

/**
 * A disabled button stays focusable, so keyboard users can reach it and hear why: its reason is
 * its tooltip, which a press opens too, since a phone has no hover.
 */
export const useButton = (props: ButtonProps) => {
  const { variant, size, icon, label, onPress, disabledReason, type, autoFocus, isCurrent } = props;
  const { isExpanded } = props;
  const [isTipOpen, setTipOpen] = useState(false);
  const isDisabled = disabledReason !== undefined;
  const handlePress = () => {
    if (isDisabled) setTipOpen(true);
    else onPress?.();
  };
  const isIconOnly = props.children === undefined && icon !== undefined;
  return {
    button: {
      className: button(defined({ variant, size, isIconOnly })),
      onPress: handlePress,
      type: isDisabled ? 'button' : (type ?? 'button'),
      ...(isDisabled && { 'aria-disabled': true }),
      ...(isCurrent === true && { 'aria-current': 'page' as const }),
      ...defined({ 'aria-label': label, 'aria-expanded': isExpanded, autoFocus }),
      ...defined({ 'data-tutorial': props['data-tutorial'] }),
    } as const,
    icon,
    tip: tipOf(props),
    isTipOpen,
    handleTipChange: setTipOpen,
  };
};
