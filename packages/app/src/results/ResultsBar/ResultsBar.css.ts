import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const bar = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'end',
  justifyContent: 'space-between',
  gap: theme.space[4],
});

/** As many metrics a row as fit, each wide enough for a DPS in the millions and its spread. */
export const metrics = style({
  flex: '1 1 32rem',
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(9rem, 1fr))',
  gap: theme.space[4],
  margin: 0,
});

export const notices = style({ display: 'flex', flexWrap: 'wrap', gap: theme.space[2] });
