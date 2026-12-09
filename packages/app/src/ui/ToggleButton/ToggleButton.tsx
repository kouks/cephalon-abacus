import type { ReactNode } from 'react';
import { ToggleButton as AriaToggleButton } from 'react-aria-components';

import { Tooltip } from '../Tooltip/Tooltip';
import * as styles from './ToggleButton.css';
import { useToggleButton } from './ToggleButton.hooks';

export type ToggleButtonProps = {
  readonly children: ReactNode;
  readonly isSelected: boolean;
  readonly onChange: (isSelected: boolean) => void;
  /** Disables the toggle, and says why. */
  readonly disabledReason?: string;
};

/** A button that stays on or off: Steel Path, Aiming. */
export const ToggleButton = (props: ToggleButtonProps) => {
  const { toggle, reason, isTipOpen, handleTipChange } = useToggleButton(props);
  const element = (
    <AriaToggleButton className={styles.toggle} {...toggle}>
      {props.children}
    </AriaToggleButton>
  );
  if (reason === undefined) return element;
  return (
    <Tooltip content={reason} isOpen={isTipOpen} onOpenChange={handleTipChange}>
      {element}
    </Tooltip>
  );
};
