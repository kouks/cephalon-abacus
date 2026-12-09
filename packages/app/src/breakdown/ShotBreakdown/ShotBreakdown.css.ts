import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const breakdown = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[4],
  padding: theme.space[4],
  border: `1px solid ${theme.color.line.strong}`,
});

export const header = style({ display: 'flex', flexDirection: 'column', gap: theme.space[1] });

export const title = style({
  margin: 0,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.medium,
});

export const total = style({
  margin: 0,
  color: theme.color.text.primary,
  fontSize: theme.size.xxl,
  fontWeight: theme.weight.bold,
  fontVariantNumeric: 'tabular-nums',
});

export const state = style({ margin: 0, color: theme.color.text.secondary });

export const chips = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.space[1],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

export const chip = style({
  padding: `${theme.space[1]} ${theme.space[2]}`,
  border: `1px solid ${theme.color.line.control}`,
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
});

export const warnings = style({ margin: 0, color: theme.color.feedback.warning });
