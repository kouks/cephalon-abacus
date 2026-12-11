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
  /** Small, in a row of toggles: a graph's, a timeline's group. */
  readonly size?: 'xs' | 'md';
};

/** A button that stays on or off: Steel Path, Aiming. */
export const ToggleButton = (props: ToggleButtonProps) => {
  const { toggle, reason, isTipOpen, handleTipChange } = useToggleButton(props);
  const element = (
    <AriaToggleButton className={styles.toggle[props.size ?? 'md']} {...toggle}>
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
