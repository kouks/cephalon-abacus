import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const body = style({ display: 'flex', flexDirection: 'column', gap: theme.space[4] });

export const stats = style({ display: 'grid', gap: theme.space[1], margin: 0 });

export const row = style({
  display: 'flex',
  justifyContent: 'space-between',
  gap: theme.space[4],
  paddingBlock: theme.space[1],
  borderBottom: `1px solid ${theme.color.line.subtle}`,
});

export const label = style({ color: theme.color.text.secondary });

export const value = style({
  margin: 0,
  color: theme.color.text.primary,
  fontVariantNumeric: 'tabular-nums',
});

export const modded = style({ color: theme.color.accent.text, fontWeight: theme.weight.semibold });

/** A damage type, set in under the damage it is part of. */
export const part = style([row, { paddingInlineStart: theme.space[4], fontSize: theme.size.sm }]);
