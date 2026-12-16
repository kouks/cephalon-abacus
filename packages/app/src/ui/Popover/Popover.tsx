import type { ReactElement, ReactNode } from 'react';
import { Dialog, DialogTrigger, Popover as AriaPopover } from 'react-aria-components';

import { defined } from '../props';
import * as styles from './Popover.css';

export type PopoverProps = {
  /** The button that opens it. */
  readonly trigger: ReactElement;
  /** What it is, for screen readers: "Graph settings". */
  readonly label: string;
  readonly children: ReactNode;
  /** Open, where what is in it closes it too: an archived build opened from it (ABA-490). */
  readonly isOpen?: boolean;
  readonly onOpenChange?: (isOpen: boolean) => void;
};

/** A small panel by the button that opened it; Escape or a click outside closes it. */
export const Popover = ({ trigger, label, children, isOpen, onOpenChange }: PopoverProps) => (
  <DialogTrigger {...defined({ isOpen, onOpenChange })}>
    {trigger}
    <AriaPopover className={styles.popover} offset={6}>
      <Dialog className={styles.dialog} aria-label={label}>
        {children}
      </Dialog>
    </AriaPopover>
  </DialogTrigger>
);
