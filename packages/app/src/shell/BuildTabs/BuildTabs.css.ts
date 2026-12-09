import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const nav = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.space[1],
});

export const list = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.space[1],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A build's tab and its actions, side by side. */
export const item = style({ display: 'flex', alignItems: 'center' });
