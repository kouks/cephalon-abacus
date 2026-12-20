import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const makeUp = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: `0 ${theme.space[3]}`,
  margin: '2px 0 0',
  padding: 0,
  color: theme.color.text.secondary,
  fontSize: theme.size.md,
  listStyle: 'none',
});

export const role = style({ display: 'inline-flex', alignItems: 'center', gap: '6px' });
