import { useState } from 'react';

/** Its list opens on a press too, since a phone has no hover (as a disabled Button's reason). */
export const useFactorName = () => {
  const [isOpen, setOpen] = useState(false);
  return { isOpen, handleOpenChange: setOpen, handlePress: () => setOpen(true) };
};
