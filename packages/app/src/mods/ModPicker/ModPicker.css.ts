import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing, REDUCED_MOTION } from '@/ui/Control.css';

import { cardHeight, cardWidth } from '../ModCard/ModCard.css';

export const picker = style({ display: 'flex', flexDirection: 'column', gap: theme.space[4] });

export const head = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: theme.space[4],
});

/** The search's label is for screen readers alone: this stands in for it, so its box lines up with the rank's. */
export const search = style({
  flex: '1 1 240px',
  maxWidth: '320px',
  '::before': {
    content: '""',
    display: 'block',
    height: '1lh',
    marginBottom: theme.space[1],
    fontSize: theme.size.md,
  },
});

export const list = style({
  display: 'grid',
  // Two a row on a phone, a little under 152px each where that is all there is.
  gridTemplateColumns: `repeat(auto-fill, minmax(min(152px, calc((100% - ${theme.space[4]}) / 2)), 1fr))`,
  gap: theme.space[4],
  margin: 0,
  // Room for the badges over the cards' corners.
  padding: theme.space[3],
  // About three rows of cards, then it scrolls, the search and rank staying in view.
  maxHeight: '40rem',
  overflowY: 'auto',
});

export const item = style([
  focusRing,
  {
    position: 'relative',
    borderRadius: theme.radius.card,
    cursor: 'pointer',
    vars: { [cardWidth]: '100%', [cardHeight]: '100%' },
    selectors: { '&[data-dragging]': { opacity: 0.5 } },
  },
]);

/**
 * The drag handle, at the card's foot: out of sight until it has focus, since a pointer drags the
 * whole card and the keyboard reaches it by Tab from its card.
 */
export const drag = style([
  focusRing,
  {
    position: 'absolute',
    insetInlineEnd: theme.space[1],
    bottom: theme.space[1],
    display: 'grid',
    placeItems: 'center',
    minWidth: '24px',
    minHeight: '24px',
    padding: 0,
    border: 0,
    borderRadius: theme.radius.sm,
    background: theme.color.surface.raised,
    color: theme.color.text.primary,
    opacity: 0,
    selectors: { '&[data-focus-visible]': { opacity: 1 } },
  },
]);

/** Why it clashes, over the card's foot: on hover and focus, and always for screen readers. */
export const clash = style({
  position: 'absolute',
  insetInline: 0,
  bottom: 0,
  padding: theme.space[2],
  borderRadius: `0 0 ${theme.radius.card} ${theme.radius.card}`,
  background: theme.color.surface.raised,
  color: theme.color.text.primary,
  fontSize: theme.size.sm,
  opacity: 0,
  transition: `opacity ${theme.motion.fast} ${theme.motion.ease}`,
  selectors: {
    [`${item}[data-hovered] &, ${item}[data-focus-visible] &`]: { opacity: 1 },
  },
  '@media': { [REDUCED_MOTION]: { transition: 'none' } },
});
