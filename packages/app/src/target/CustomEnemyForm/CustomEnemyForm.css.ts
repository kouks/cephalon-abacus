import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const form = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'start',
  gap: theme.space[4],
});

/** As many columns of fields as fit. */
export const fields = style({
  alignSelf: 'stretch',
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(10rem, 1fr))',
  alignItems: 'start',
  gap: theme.space[4],
});
