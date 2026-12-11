import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** Many pellets scroll sideways rather than squeeze. */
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

globalStyle(`${table} th, ${table} td`, {
  height: '1.75rem',
  padding: `0 ${theme.space[2]}`,
  borderBottom: `1px solid ${theme.color.line.subtle}`,
  textAlign: 'right',
  whiteSpace: 'nowrap',
  fontWeight: theme.weight.regular,
});

globalStyle(`${table} th:first-child`, { paddingInlineStart: 0, textAlign: 'left' });

globalStyle(`${table} thead th`, {
  borderBottomColor: theme.color.line.strong,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
});

/** A pellet's hit, its damage over its bar, at the foot of a tall cell, on the right as its number is. */
export const hit = style({
  selectors: { [`${table} &`]: { height: '5rem', verticalAlign: 'bottom' } },
});

export const column = style({
  display: 'block',
  width: '1.25rem',
  marginInlineStart: 'auto',
  marginBlockStart: theme.space[1],
  borderRadius: `${theme.radius.sm} ${theme.radius.sm} 0 0`,
});

/** A status a line, so a pellet's column stays narrow. */
export const status = style({ display: 'block' });
