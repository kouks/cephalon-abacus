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
 * How far past where the section sticks the page scrolls before the results fold: more than folding
 * takes away (26px in Chromium), as the browser's scroll anchoring moves the page back by as much,
 * which would otherwise unstick them, and fold and unfold them in a loop.
 */
const SLACK = 64;

/**
 * Whether the results are folded (ABA-476): stuck to the top and scrolled well past where they
 * stuck, till they come unstuck. Only where the section sticks, on a wide screen.
 */
const useFolded = () => {
  const [isFolded, setFolded] = useState(false);
  // A stable ref, so React doesn't listen again on every render.
  const sectionRef = useCallback((element: HTMLElement | null) => {
    if (element === null) return undefined;
    let sticksAt: number | undefined;
    const handleScroll = () => {
      const style = getComputedStyle(element);
      const stickTop = Number.parseFloat(style.top);
      const { top } = element.getBoundingClientRect();
      if (style.position !== 'sticky' || top > stickTop + 0.5) {
        sticksAt = window.scrollY + top - stickTop;
        setFolded(false);
      } else if (sticksAt === undefined || window.scrollY - sticksAt > SLACK) setFolded(true);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);
  return { sectionRef, isFolded };
};

/**
 * Whether the target dialog is open: Change target opens it; the enemy at its level, once evaluated;
 * and the target line's height, which the section sticks past.
 */
export const useRunSection = (reply: RunSectionProps['reply']) => {
  const [isTargetOpen, setTargetOpen] = useState(false);
  return {
    ...useTargetHeight(),
    ...useFolded(),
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
