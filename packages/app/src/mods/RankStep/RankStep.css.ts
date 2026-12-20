import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { TOUCH } from '@/ui/Control.css';

import { FOOT_HEIGHT } from '../ModCard/ModCard.css';

const SIZE = '24px';

/**
 * In the strip under the card's rule, centred in it, right of its pips, its end at the rule's, over
 * the slot's own button; a row of its own on a phone.
 */
export const step = style({
  position: 'absolute',
  right: theme.space[3],
  bottom: `calc((${FOOT_HEIGHT} - ${SIZE}) / 2)`,
  zIndex: 1,
  display: 'flex',
  gap: '2px',
  '@media': {
    [TOUCH]: {
      position: 'static',
      justifyContent: 'flex-end',
      padding: `0 ${theme.space[2]} ${theme.space[2]}`,
    },
  },
});

/**
 * One each side of an arcane's hexagon, 56px wide and 64px tall, 8px down its card, level with its
 * middle; what is between them stays the slot's own button.
 */
export const around = style({
  position: 'absolute',
  top: `calc(${theme.space[2]} + (64px - ${SIZE}) / 2)`,
  left: '50%',
  translate: '-50% 0',
  zIndex: 1,
  display: 'flex',
  gap: `calc(56px + 2 * ${theme.space[2]})`,
  pointerEvents: 'none',
  '@media': {
    [TOUCH]: { top: `calc(${theme.space[2]} + (64px - ${theme.control.lg}) / 2)`, gap: '56px' },
  },
});

export const button = style({
  pointerEvents: 'auto',
  display: 'grid',
  placeItems: 'center',
  width: SIZE,
  height: SIZE,
  padding: 0,
  border: 0,
  borderRadius: theme.radius.sm,
  background: 'none',
  color: 'inherit',
  cursor: 'pointer',
  selectors: {
    '&[data-hovered]': { background: theme.color.overlay.shadow },
    '&[data-pressed]': { background: theme.color.overlay.scrim },
    // Its rank at an end: still there, so the pair says what it is, but dim.
    '&[data-disabled]': { opacity: 0.35, cursor: 'not-allowed' },
  },
  '@media': { [TOUCH]: { width: theme.control.lg, height: theme.control.lg } },
});
