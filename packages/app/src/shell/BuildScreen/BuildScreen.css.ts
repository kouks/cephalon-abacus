import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The bar on top, the footer at the foot however short the page, the screen between. */
export const screen = style({ display: 'flex', flexDirection: 'column', minHeight: '100vh' });

export const main = style({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[4],
  width: '100%',
  // Used mostly on a desktop, so it takes the room a wide screen has.
  maxWidth: '112rem',
  margin: '0 auto',
  padding: theme.space[4],
  boxSizing: 'border-box',
});
