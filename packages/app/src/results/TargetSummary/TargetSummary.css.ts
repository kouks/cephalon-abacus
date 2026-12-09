import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const summary = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.space[3],
});

export const text = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  minWidth: 0,
});

export const target = style({
  color: theme.color.text.primary,
  fontSize: theme.size.lg,
  fontWeight: theme.weight.semibold,
});

export const effort = style({ color: theme.color.text.secondary, fontSize: theme.size.md });
