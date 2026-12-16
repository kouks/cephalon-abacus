import type { ReactElement, ReactNode } from 'react';
import {
  Dialog,
  DialogTrigger,
  Popover as AriaPopover,
  type PopoverProps as AriaPopoverProps,
} from 'react-aria-components';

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
  /** A panel of controls, or a list of rows to its edges that scrolls: the archive (ABA-501). */
  readonly variant?: 'panel' | 'list';
  /** Where focus goes as it closes, where its button went with what was done in it (ABA-501). */
  readonly restoreFocus?: AriaPopoverProps['restoreFocus'];
};

const LOOKS = {
  panel: { popover: styles.popover, dialog: styles.dialog },
  list: { popover: styles.list, dialog: styles.listDialog },
};

/** A small panel by the button that opened it; Escape or a click outside closes it. */
export const Popover = (props: PopoverProps) => {
  const { trigger, label, children, isOpen, onOpenChange, variant = 'panel', restoreFocus } = props;
  return (
    <DialogTrigger {...defined({ isOpen, onOpenChange })}>
      {trigger}
      <AriaPopover className={LOOKS[variant].popover} offset={6} {...defined({ restoreFocus })}>
        <Dialog className={LOOKS[variant].dialog} aria-label={label}>
          {children}
        </Dialog>
      </AriaPopover>
    </DialogTrigger>
  );
};
