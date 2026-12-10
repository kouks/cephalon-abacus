import { useCallback, useState } from 'react';

import { assignInlineVars } from '@vanilla-extract/dynamic';

import type { RunSectionProps } from './RunSection';
import { targetHeight } from './RunSection.css';

/**
 * How tall the target's line is, so the section sticks with it scrolled away. Measured as it
 * changes; jsdom has no ResizeObserver, so tests keep 0.
 */
const useTargetHeight = () => {
  const [height, setHeight] = useState(0);
  // A stable ref, so React doesn't observe the line again on every render.
  const targetRef = useCallback((element: HTMLDivElement | null) => {
    if (element === null || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(([entry]) => {
      setHeight(entry?.borderBoxSize[0]?.blockSize ?? 0);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);
  return { targetRef, style: assignInlineVars({ [targetHeight]: `${String(height)}px` }) };
};

/**
 * Whether the target dialog is open: Change target opens it; the enemy at its level, once evaluated;
 * and the target line's height, which the section sticks past.
 */
export const useRunSection = (reply: RunSectionProps['reply']) => {
  const [isTargetOpen, setTargetOpen] = useState(false);
  return {
    ...useTargetHeight(),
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
