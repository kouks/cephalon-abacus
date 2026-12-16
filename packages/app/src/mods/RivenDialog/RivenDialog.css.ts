import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The screenshot strip over the form. */
export const body = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[5],
});
