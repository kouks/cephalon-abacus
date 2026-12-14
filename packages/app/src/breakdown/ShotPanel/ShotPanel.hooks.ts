import { useId, useState } from 'react';

import { capitalised } from '@/format/attackWords';
import { formatShort } from '@/format/numbers';
import { defined } from '@/ui/props';

import type { ShotPanelProps } from './ShotPanel';

/** A step's press, or why there is none, for a button that shows its label as its text. */
const pressOf = ({ onPress, disabledReason }: ShotPanelProps['previous']) =>
  defined({ onPress, disabledReason });

type Parts = ShotPanelProps['summary']['types'];

const shortOf = (parts: Parts) =>
  parts.map((part) => ({ ...part, amount: formatShort(part.amount) }));

/** The shot's heading, its pellets' table's name, and the dialog of its every factor, with the shots either side. */
export const useShotPanel = (props: ShotPanelProps) => {
  const headingId = useId();
  const [isOpen, setOpen] = useState(false);
  return {
    headingId,
    // Short, as the run's views show damage; its every factor keeps the exact numbers.
    summary: {
      ...props.summary,
      total: formatShort(props.summary.total),
      tiers: shortOf(props.summary.tiers),
      types: shortOf(props.summary.types),
    },
    pelletsLabel: `${capitalised(props.words.pellet)}s of ${props.title.toLowerCase()}`,
    closeLabel: `Close the ${props.words.shot}`,
    factorsLabel: `Every factor of this ${props.words.shot}`,
    handleOpen: () => setOpen(true),
    previous: pressOf(props.previous),
    next: pressOf(props.next),
    dialog: { isOpen, onOpenChange: setOpen },
  };
};
