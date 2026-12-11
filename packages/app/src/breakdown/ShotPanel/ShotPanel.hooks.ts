import { useId, useState } from 'react';

import { defined } from '@/ui/props';

import type { ShotPanelProps } from './ShotPanel';

/** A step's press, or why there is none, for a button that shows its label as its text. */
const pressOf = ({ onPress, disabledReason }: ShotPanelProps['previous']) =>
  defined({ onPress, disabledReason });

/** The shot's heading, its pellets' table's name, and the dialog of its every factor, with the shots either side. */
export const useShotPanel = (props: ShotPanelProps) => {
  const headingId = useId();
  const [isOpen, setOpen] = useState(false);
  return {
    headingId,
    summary: props.summary,
    pelletsLabel: `Pellets of ${props.title.toLowerCase()}`,
    handleOpen: () => setOpen(true),
    previous: pressOf(props.previous),
    next: pressOf(props.next),
    dialog: { isOpen, onOpenChange: setOpen },
  };
};
