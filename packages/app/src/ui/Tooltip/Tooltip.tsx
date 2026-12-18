import type { ReactElement, ReactNode } from 'react';
import type { TooltipProps as AriaTooltipProps } from 'react-aria-components';
import { Tooltip as AriaTooltip, TooltipTrigger } from 'react-aria-components';

import { defined } from '../props';
import * as styles from './Tooltip.css';

export type TooltipProps = {
  /** What the tooltip says. */
  readonly content: ReactNode;
  /** A focusable control: the tooltip opens on its hover and keyboard focus. */
  readonly children: ReactElement;
  readonly isOpen?: boolean;
  readonly onOpenChange?: (isOpen: boolean) => void;
  /** Room for a list of rows, each a name and its state at either end. */
  readonly isWide?: boolean;
  /** Where it opens beside its control: above it unless set, and flipped where there is no room. */
  readonly placement?: AriaTooltipProps['placement'];
};

/** A short note about a control, shown on hover and keyboard focus, and gone on Escape. */
export const Tooltip = (props: TooltipProps) => (
  <TooltipTrigger
    delay={400}
    closeDelay={100}
    {...defined({ isOpen: props.isOpen, onOpenChange: props.onOpenChange })}
  >
    {props.children}
    <AriaTooltip
      className={props.isWide === true ? styles.wide : styles.tooltip}
      offset={6}
      {...defined({ placement: props.placement })}
    >
      {props.content}
    </AriaTooltip>
  </TooltipTrigger>
);
