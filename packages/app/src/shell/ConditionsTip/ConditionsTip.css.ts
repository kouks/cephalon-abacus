import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const rows = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  margin: `${theme.space[1]} 0 0`,
  padding: 0,
  listStyle: 'none',
});

/** Its name and trigger at the start, its state at the end. */
export const row = style({ display: 'flex', justifyContent: 'space-between', gap: theme.space[4] });

export const name = style({ minWidth: 0 });

export const detail = style({ color: theme.color.text.muted });

export const state = style({ flex: 'none', fontVariantNumeric: 'tabular-nums' });
