import { useId, useState } from 'react';

import type { ShotPanelProps } from './ShotPanel';

/** The shot's heading, its pellets' table's name, and the dialog of its every factor. */
export const useShotPanel = (props: ShotPanelProps) => {
  const headingId = useId();
  const [isOpen, setOpen] = useState(false);
  return {
    headingId,
    summary: props.summary,
    pelletsLabel: `Pellets of ${props.title.toLowerCase()}`,
    handleOpen: () => setOpen(true),
    dialog: { isOpen, onOpenChange: setOpen },
  };
};
