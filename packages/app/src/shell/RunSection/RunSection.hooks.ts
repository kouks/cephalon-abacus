import { useState } from 'react';

/** Whether the target dialog is open: Change target opens it. */
export const useRunSection = () => {
  const [isTargetOpen, setTargetOpen] = useState(false);
  return {
    isTargetOpen,
    handleChangeTarget: () => {
      setTargetOpen(true);
    },
    handleTargetOpen: setTargetOpen,
  };
};
