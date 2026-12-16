import { useState } from 'react';

import type { ArchiveProps } from './Archive';

/** Whether it is open, and each item's row: opening one closes it, restoring one leaves it open. */
export const useArchive = ({ items, onOpen, onRestore }: ArchiveProps) => {
  const [isOpen, setOpen] = useState(false);
  return {
    isOpen,
    setOpen,
    rows: items.map(({ id, name }) => ({
      id,
      name,
      handleOpen: () => {
        setOpen(false);
        onOpen(id);
      },
      handleRestore: () => {
        onRestore(id);
      },
    })),
  };
};
