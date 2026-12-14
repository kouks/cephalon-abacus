import type { ReactElement, ReactNode } from 'react';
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
};

/** A short note about a control, shown on hover and keyboard focus, and gone on Escape. */
export const Tooltip = ({ content, children, isOpen, onOpenChange, isWide }: TooltipProps) => (
  <TooltipTrigger delay={400} closeDelay={100} {...defined({ isOpen, onOpenChange })}>
    {children}
    <AriaTooltip className={isWide === true ? styles.wide : styles.tooltip} offset={6}>
      {content}
    </AriaTooltip>
  </TooltipTrigger>
);
