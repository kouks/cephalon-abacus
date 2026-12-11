import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const scroll = style({
  overflowX: 'auto',
  outline: 'none',
  selectors: {
    '&:focus-visible': {
      outline: `${theme.focus.width} solid ${theme.color.accent.base}`,
      outlineOffset: theme.focus.offset,
    },
  },
});

export const table = style({
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: theme.size.md,
  fontVariantNumeric: 'tabular-nums',
});

const CELL = {
  height: '2.25rem',
  padding: `0 ${theme.space[3]}`,
  borderBottom: `1px solid ${theme.color.line.subtle}`,
  textAlign: 'right',
  whiteSpace: 'nowrap',
} as const;

export const head = style({
  ...CELL,
  height: '2rem',
  borderBottomColor: theme.color.line.strong,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.medium,
  selectors: { '&:nth-child(-n+2)': { textAlign: 'left' } },
});

export const name = style({
  ...CELL,
  width: '20%',
  textAlign: 'left',
  fontWeight: theme.weight.regular,
});

/** A part sits in under what it is part of, by its depth. */
export const label = style({
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[2],
  selectors: {
    'tr[data-depth="1"] &': {
      paddingInlineStart: theme.space[8],
      color: theme.color.text.secondary,
    },
  },
});

export const cell = style({ ...CELL, width: '38%', textAlign: 'left' });

export const value = style({ ...CELL });

/** The total's cells, over the cells' own styles. */
export const total = style({
  borderBottom: 0,
  borderTop: `1px solid ${theme.color.line.strong}`,
  fontWeight: theme.weight.semibold,
});

export const amount = style({ display: 'flex', alignItems: 'center', gap: theme.space[3] });

export const share = style({
  flex: 'none',
  width: '3.25rem',
  textAlign: 'right',
  color: theme.color.text.secondary,
});

export const track = style({
  display: 'flex',
  flex: 1,
  height: '0.625rem',
  borderRadius: theme.radius.sm,
  background: theme.color.surface.raised,
  overflow: 'hidden',
});

export const figure = style({ flex: 'none', minWidth: '4rem', textAlign: 'right' });

export const swatch = style({
  flex: 'none',
  width: theme.space[2],
  height: theme.space[2],
  borderRadius: theme.radius.sm,
});
