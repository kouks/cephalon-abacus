import { setElementVars } from '@vanilla-extract/dynamic';
import type { PointerEvent } from 'react';

import { REDUCED_MOTION } from '@/ui/Control.css';

import * as frame from '../CardFrame.css';
import { FIT_NOTES, marksOf, materialOf, setMarksOf, shownDrain } from '../cards';
import { tiltAt } from '../tilt';
import type { ModCardProps } from './ModCard';

/** Characters of description past which it is set a size down. */
const LONG = 90;

const FLAT = {
  [frame.rotateX]: '0deg',
  [frame.rotateY]: '0deg',
  [frame.lift]: '1',
  [frame.glow]: '0',
};

/** The card leans toward a mouse, not a finger or pen, and not where motion is reduced. */
const handleLean = (event: PointerEvent<HTMLElement>) => {
  if (event.pointerType !== 'mouse' || window.matchMedia(REDUCED_MOTION).matches) return;
  const card = event.currentTarget;
  const lean = tiltAt(card.getBoundingClientRect(), event.clientX, event.clientY);
  setElementVars(card, {
    [frame.rotateX]: `${lean.rotateX.toFixed(2)}deg`,
    [frame.rotateY]: `${lean.rotateY.toFixed(2)}deg`,
    [frame.glareX]: `${(lean.across * 100).toFixed(1)}%`,
    [frame.glareY]: `${(lean.down * 100).toFixed(1)}%`,
    [frame.lift]: '1.03',
    [frame.glow]: '1',
  });
};

/**
 * Its material, the drain to show and what its slot did to it, its pips and set marks, and how it
 * leans toward the pointer.
 */
export const useModCard = (props: ModCardProps) => {
  const { mod, rank, drain, fit = 'neutral', set } = props;
  const most = mod.rank?.max ?? 0;
  const at = rank ?? most;
  return {
    material: materialOf(mod),
    frame: props.isCollapsible === true ? frame.collapsible : frame.frame,
    drain: shownDrain(mod, at, drain),
    fit,
    drainNote: FIT_NOTES[fit],
    lines: mod.description ?? [],
    isLong: (mod.description ?? []).join(' ').length > LONG,
    pips: marksOf(most, at),
    rankLabel: `Rank ${String(at)} of ${String(most)}`,
    ...setMarksOf(set),
    handlePointerMove: handleLean,
    handlePointerLeave: (event: PointerEvent<HTMLElement>) => {
      setElementVars(event.currentTarget, FLAT);
    },
  };
};
