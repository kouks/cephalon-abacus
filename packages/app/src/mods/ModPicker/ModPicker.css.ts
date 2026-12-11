import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing, REDUCED_MOTION } from '@/ui/Control.css';

import { collapsedHeight } from '../CardFrame.css';
import { cardHeight, cardWidth } from '../ModCard/ModCard.css';

/** The foot of the weapon's band. */
export const picker = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  padding: `${theme.space[3]} ${theme.space[5]} ${theme.space[2]}`,
});

/** Its chevron as far in as the band's other fold buttons, its title lined up with the cards. */
export const title = style({ marginInlineStart: `calc(${theme.space[3]} - ${theme.space[5]})` });

export const head = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.space[4],
});

export const search = style({ flex: '1 1 240px', maxWidth: '320px' });

export const polarity = style({ flex: '0 1 12rem' });

const PICKED_HEIGHT = '6.25rem';
/**
 * Three rows of collapsed cards, filling columns, that scroll sideways. A phone, whose cards stay
 * whole, has one row.
 */
export const list = style({
  display: 'grid',
  gridAutoFlow: 'column',
  gridTemplateRows: `repeat(3, ${PICKED_HEIGHT})`,
  gridAutoColumns: '13rem',
  gap: theme.space[4],
  // Room for the badges over the cards' corners, and the scrollbar, out in the page's gutter, so the
  // cards line up with the search at either end of the scroll.
  marginBlock: 0,
  marginInline: `calc(-1 * ${theme.space[3]})`,
  padding: theme.space[3],
  overflowX: 'auto',
  overflowY: 'hidden',
  // Collapsed, with no gain to show: wider than tall.
  vars: { [collapsedHeight]: PICKED_HEIGHT },
  '@media': { '(hover: none)': { gridTemplateRows: 'auto', gridAutoColumns: '152px' } },
  // Empty, its message spans the list, centred, rather than taking the first card's cell.
  selectors: { '&[data-empty]': { display: 'block' } },
});

export const item = style([
  focusRing,
  {
    position: 'relative',
    borderRadius: theme.radius.card,
    cursor: 'pointer',
    vars: { [cardWidth]: '100%', [cardHeight]: '100%' },
    selectors: {
      '&[data-dragging]': { opacity: 0.5 },
    },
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
  // Over an opened card.
  zIndex: 3,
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
