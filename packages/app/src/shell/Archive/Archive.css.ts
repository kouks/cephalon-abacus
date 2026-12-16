import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A name, which opens it, and the button that restores it, at the row's end. */
export const row = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.space[2],
});
