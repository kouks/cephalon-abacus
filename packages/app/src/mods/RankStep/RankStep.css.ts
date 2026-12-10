import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { TOUCH } from '@/ui/Control.css';

/** In the card's foot, right of its pips, over the slot's own button; a row of its own on a phone. */
export const step = style({
  position: 'absolute',
  right: theme.space[2],
  bottom: theme.space[1],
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

const SIZE = '24px';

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
  },
  '@media': { [TOUCH]: { width: theme.control.lg, height: theme.control.lg } },
});

export const gap = style({
  width: SIZE,
  height: SIZE,
  '@media': { [TOUCH]: { width: theme.control.lg, height: theme.control.lg } },
});
