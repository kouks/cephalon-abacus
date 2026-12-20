import type { ReactNode } from 'react';
import { Button as AriaButton } from 'react-aria-components';

import { Icon, type IconProps } from '../Icon/Icon';
import { Tooltip } from '../Tooltip/Tooltip';
import { useButton } from './Button.hooks';

type Content =
  | { readonly children: ReactNode; readonly icon?: IconProps['name']; readonly label?: never }
  /** An icon alone names its action in `label`, which its tooltip shows too. */
  | { readonly icon: IconProps['name']; readonly label: string; readonly children?: never };

export type ButtonProps = Content & {
  readonly variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'bin';
  readonly size?: 'xs' | 'sm' | 'md' | 'lg';
  readonly type?: 'button' | 'submit';
  readonly onPress?: () => void;
  /** Takes focus as it appears: the safe choice of an alert dialog. */
  readonly autoFocus?: boolean;
  /** It shows what is open now: the build tab on screen. */
  readonly isCurrent?: boolean;
  /** It shows or hides something, which is shown now: a section's collapse button. */
  readonly isExpanded?: boolean;
  /** Disables the button, and says why: a control is never disabled without a reason. */
  readonly disabledReason?: string;
  /** What the tutorial knows it by, where it goes to it or presses it (ABA-621). */
  readonly 'data-tutorial'?: string;
};

/** A button, its label a verb that says exactly what happens. */
export const Button = (props: ButtonProps) => {
  const { button, icon, tip, isTipOpen, handleTipChange } = useButton(props);
  const element = (
    <AriaButton {...button}>
      {icon !== undefined && <Icon name={icon} />}
      {props.children}
    </AriaButton>
  );
  if (tip === undefined) return element;
  return (
    <Tooltip content={tip} isOpen={isTipOpen} onOpenChange={handleTipChange}>
      {element}
    </Tooltip>
  );
};
