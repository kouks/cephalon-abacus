import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const metric = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  margin: 0,
});

export const label = style({
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});

export const value = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'baseline',
  gap: theme.space[2],
  margin: 0,
  color: theme.color.text.primary,
  fontSize: theme.size.xl,
  fontWeight: theme.weight.bold,
  fontVariantNumeric: 'tabular-nums',
});

export const spread = style({
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.regular,
});

export const change = style({
  margin: 0,
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
});

export const note = style({ margin: 0, color: theme.color.text.muted, fontSize: theme.size.sm });
