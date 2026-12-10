import { useState } from 'react';

import type { RunSectionProps } from './RunSection';

/** Whether the target dialog is open: Change target opens it; and the enemy at its level, once evaluated. */
export const useRunSection = (reply: RunSectionProps['reply']) => {
  const [isTargetOpen, setTargetOpen] = useState(false);
  return {
    ...(reply?.status === 'evaluated' && {
      enemy: reply.result.enemy,
      effectiveHealth: reply.result.effectiveHealth,
    }),
    isTargetOpen,
    handleChangeTarget: () => {
      setTargetOpen(true);
    },
    handleTargetOpen: setTargetOpen,
  };
};
