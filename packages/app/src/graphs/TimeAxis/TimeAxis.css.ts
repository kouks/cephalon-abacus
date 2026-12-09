import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** On a phone every other tick's label, but the last, makes way for its neighbours. */
export const tick = style({
  position: 'absolute',
  top: 0,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  whiteSpace: 'nowrap',
  '@media': {
    'screen and (max-width: 40rem)': {
      selectors: { '&:nth-child(even):not(:last-child)': { visibility: 'hidden' } },
    },
  },
});
