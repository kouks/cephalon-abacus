import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

import { COLLAPSED_HEIGHT } from '../CardFrame.css';
import { cardHeight, cardWidth } from '../ModCard/ModCard.css';

/** Lit while a mod is dragged over it. Its card fills it, as tall as the row. */
export const zone = style({
  position: 'relative',
  width: '100%',
  height: '100%',
  vars: { [cardWidth]: '100%', [cardHeight]: '100%' },
  borderRadius: theme.radius.card,
  outline: `${theme.focus.width} dashed transparent`,
  outlineOffset: '3px',
  selectors: {
    // The slot the next pick fills is marked as a drop target is: a mod goes there (ABA-301).
    '&[data-drop-target], &[data-next]': { outlineColor: theme.color.accent.base },
    '&[data-dragging]': { opacity: 0.5 },
  },
});

/**
 * Where its polarizer sits: the slot's top right corner, whatever its card does. Over its own card,
 * opened or not, and under a neighbour's opened card (CardFrame's 11, ABA-322).
 */
export const polarizer = style({
  position: 'absolute',
  top: 0,
  right: 0,
  zIndex: 3,
  selectors: { [`${zone}:hover > &, ${zone}:has([data-focus-visible]) > &`]: { zIndex: 12 } },
});

export const button = style([
  focusRing,
  {
    display: 'block',
    width: '100%',
    height: '100%',
    padding: 0,
    border: 0,
    background: 'none',
    borderRadius: theme.radius.card,
    cursor: 'pointer',
    color: theme.color.text.muted,
    transition: `transform ${theme.motion.fast} ${theme.motion.ease}`,
    selectors: { '&[data-pressed]': { transform: 'scale(0.97)' } },
    '@media': { '(prefers-reduced-motion: reduce)': { transition: 'none' } },
  },
]);

/** A mod that is wrong here has a danger outline and a badge, and its reason in words. */
export const problemButton = style([
  button,
  { outline: `${theme.focus.width} solid ${theme.color.feedback.danger}`, outlineOffset: '2px' },
]);

/** A filled slot's button: over its whole card, which it leaves to show through. */
export const cover = style([
  focusRing,
  {
    position: 'absolute',
    inset: 0,
    padding: 0,
    border: 0,
    background: 'none',
    borderRadius: theme.radius.card,
    cursor: 'pointer',
  },
]);

export const problemCover = style([
  cover,
  { outline: `${theme.focus.width} solid ${theme.color.feedback.danger}`, outlineOffset: '2px' },
]);

export const empty = style({
  position: 'relative',
  width: '100%',
  height: '100%',
  aspectRatio: '152 / 200',
  // As tall as a collapsed card, where cards collapse.
  '@media': { '(hover: hover)': { aspectRatio: 'auto', minHeight: COLLAPSED_HEIGHT } },
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: theme.space[2],
  border: `1px dashed ${theme.color.line.control}`,
  borderRadius: theme.radius.card,
  selectors: { [`${button}[data-hovered] &`]: { background: theme.color.surface.hover } },
});

export const corner = style({
  position: 'absolute',
  top: theme.space[2],
  right: theme.space[2],
  fontSize: theme.size.lg,
});

/** A warning on a mod card's top left corner, over its edge: a slot's problem, a picker's clash. */
export const badge = style({
  position: 'absolute',
  top: `calc(-1 * ${theme.space[2]})`,
  left: `calc(-1 * ${theme.space[2]})`,
  display: 'grid',
  placeItems: 'center',
  width: '24px',
  height: '24px',
  borderRadius: '50%',
  background: theme.color.feedback.danger,
  color: theme.color.text.inverse,
  pointerEvents: 'none',
  // Over an opened card.
  zIndex: 3,
});
