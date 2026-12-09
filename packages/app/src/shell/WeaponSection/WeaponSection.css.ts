import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The weapon beside its mods, under them on a phone. */
export const section = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'start',
  gap: theme.space[4],
});

export const weapon = style({
  flex: '0 1 22rem',
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[3],
});

export const mods = style({ flex: '1 1 40rem', minWidth: 0 });

export const target = style({
  margin: 0,
  color: theme.color.text.secondary,
  fontSize: theme.size.md,
  fontWeight: theme.weight.semibold,
});
