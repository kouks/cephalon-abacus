import type { ReactElement, ReactNode } from 'react';
import { Dialog, DialogTrigger, Popover as AriaPopover } from 'react-aria-components';

import * as styles from './Popover.css';

export type PopoverProps = {
  /** The button that opens it. */
  readonly trigger: ReactElement;
  /** What it is, for screen readers: "Graph settings". */
  readonly label: string;
  readonly children: ReactNode;
};

/** A small panel by the button that opened it; Escape or a click outside closes it. */
export const Popover = ({ trigger, label, children }: PopoverProps) => (
  <DialogTrigger>
    {trigger}
    <AriaPopover className={styles.popover} offset={6}>
      <Dialog className={styles.dialog} aria-label={label}>
        {children}
      </Dialog>
    </AriaPopover>
  </DialogTrigger>
);
