import { useState } from 'react';
import type { Key } from 'react-aria-components';

import { FORMA_POLARITIES, POLARITY_NAMES } from '../polarities';
import type { PolarizerProps } from './Polarizer';

const NONE = 'none';

const OPTIONS = [
  ...FORMA_POLARITIES.map((polarity) => ({
    id: polarity,
    name: POLARITY_NAMES[polarity],
    polarity,
  })),
  { id: NONE, name: 'No polarity', polarity: undefined },
];

/** Whether the row is open, and a pick from it, which closes it. */
export const usePolarizer = ({ slotLabel, polarity, onChange }: PolarizerProps) => {
  const [isOpen, setOpen] = useState(false);
  const handleChange = (keys: Set<Key>) => {
    const picked = OPTIONS.find(({ id }) => keys.has(id));
    if (picked !== undefined) onChange(picked.polarity ?? NONE);
    setOpen(false);
  };
  const name = polarity === undefined ? 'none' : POLARITY_NAMES[polarity];
  return {
    trigger: { isOpen, onOpenChange: setOpen },
    label: `Polarize ${slotLabel}, now ${name}`,
    dialogLabel: `Polarity of ${slotLabel}`,
    options: OPTIONS,
    group: {
      selectionMode: 'single' as const,
      disallowEmptySelection: true,
      selectedKeys: [polarity ?? NONE],
      onSelectionChange: handleChange,
    },
  };
};
