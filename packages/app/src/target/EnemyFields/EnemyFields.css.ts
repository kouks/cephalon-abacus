import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const fields = style({ display: 'flex', flexDirection: 'column', gap: theme.space[3] });

/** The level and Steel Path side by side, the checkbox level with the box. */
export const row = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'end',
  gap: theme.space[4],
});
