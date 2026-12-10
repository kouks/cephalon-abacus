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

export const button = style({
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
