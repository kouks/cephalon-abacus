import { assignInlineVars, setElementVars } from '@vanilla-extract/dynamic';
import { type PointerEvent, useId } from 'react';

import { pending } from '@/ui/Pending.css';

import * as frame from '../CardFrame.css';
import { FIT_NOTES, marksOf, materialOf, setBoostOf, setMarksOf, shownDrain } from '../cards';
import { linesAt } from '../cardLines';
import { tiltAt } from '../tilt';

import type { ModCardProps } from './ModCard';
import * as styles from './ModCard.css';

/** Characters of description past which it is set a size down. */
const LONG = 90;

const FLAT = {
  [frame.rotateX]: '0deg',
  [frame.rotateY]: '0deg',
  [frame.lift]: '1',
  [frame.glow]: '0',
};

/** The card leans toward a mouse, not a finger or pen; where motion is reduced, CSS ignores it. */
const handleLean = (event: PointerEvent<HTMLElement>) => {
  if (event.pointerType !== 'mouse') return;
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

/** The gain pill's class, fading while its build's gains are fought (ABA-462); none with none coming. */
const gainClassOf = ({ mod, gain, isGainPending }: ModCardProps) => {
  const shown = mod.kind === 'arcane' ? styles.arcaneGain : styles.gain;
  if (isGainPending === true) return `${shown} ${pending}`;
  return gain === undefined ? undefined : shown;
};

/** What a screen reader hears after the gain, or in place of it while there is none (ABA-462). */
const gainNoteOf = ({ gain, isGainPending }: ModCardProps) => {
  if (gain === undefined) return 'being worked out';
  return isGainPending === true ? ' vs without it, being worked out again' : ' vs without it';
};

/**
 * Its material, the drain to show and what its slot did to it, its text's numbers at its rank and
 * set, its pips and set marks, and how it leans toward the pointer.
 */
export const useModCard = (props: ModCardProps) => {
  const { mod, rank, drain, fit = 'neutral', set } = props;
  const most = mod.rank?.max ?? 0;
  const at = rank ?? most;
  // An anchor name is a dashed ident: React's ids hold colons or guillemets.
  const anchor = `--card-${useId().replace(/[^\w-]/g, '')}`;
  const isArcane = mod.kind === 'arcane';
  return {
    isArcane,
    surface: (isArcane ? styles.arcanes : styles.materials)[materialOf(mod)],
    frame: props.isCollapsible === true ? frame.collapsible : frame.frame,
    frameStyle: assignInlineVars({ [frame.anchor]: anchor }),
    drain: shownDrain(mod, at, drain),
    fit,
    drainNote: FIT_NOTES[fit],
    gainClass: gainClassOf(props),
    gainNote: gainNoteOf(props),
    lines: linesAt(mod, at, setBoostOf(set)),
    isLong: (mod.description ?? []).join(' ').length > LONG,
    rank: at,
    most,
    pips: marksOf(most, at),
    rankLabel: `Rank ${String(at)} of ${String(most)}`,
    ...setMarksOf(set),
    handlePointerMove: handleLean,
    handlePointerLeave: (event: PointerEvent<HTMLElement>) => {
      setElementVars(event.currentTarget, FLAT);
    },
  };
};
