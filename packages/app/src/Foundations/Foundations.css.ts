import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const root = style({ display: 'flex', flexDirection: 'column', gap: theme.space[6] });

export const heading = style({
  margin: 0,
  fontFamily: theme.font.display,
  fontSize: theme.size.lg,
  fontWeight: theme.weight.semibold,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});

export const grid = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
  gap: theme.space[3],
});

export const swatch = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  fontSize: theme.size.sm,
  color: theme.color.text.muted,
});

export const chip = style({
  height: '48px',
  borderRadius: theme.radius.md,
  border: `1px solid ${theme.color.line.strong}`,
});

export const name = style({ color: theme.color.text.primary });

export const card = style({
  height: '120px',
  boxSizing: 'border-box',
  padding: theme.space[3],
  borderRadius: theme.radius.card,
  borderWidth: '1px',
  borderStyle: 'solid',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
});

export const cardName = style({
  fontFamily: theme.font.display,
  fontSize: theme.size.base,
  fontWeight: theme.weight.semibold,
  textTransform: 'uppercase',
});

export const row = style({ display: 'flex', alignItems: 'baseline', gap: theme.space[4] });

export const bar = style({ height: theme.space[3], background: theme.color.accent.base });
