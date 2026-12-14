import { useState } from 'react';

import { buttonLines } from '../meleeText';
import type { MeleeButtonProps } from './MeleeButton';

/** Its two lines, and whether the dialog is open. */
export const useMeleeButton = ({ build, context }: MeleeButtonProps) => {
  const [isOpen, setOpen] = useState(false);
  const lines = buttonLines(build, context);
  return {
    lines,
    // Its two lines as one name: "Forward combo, Cleaving Whirlwind · Heavy at 12x".
    label: [lines.title, lines.detail].filter((line) => line !== '').join(', '),
    isOpen,
    handleOpenChange: setOpen,
    handleOpen: () => {
      setOpen(true);
    },
  };
};
