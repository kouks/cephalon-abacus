import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const controls = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'end',
  gap: theme.space[3],
});

export const progress = style({ flex: '1 1 12rem' });
