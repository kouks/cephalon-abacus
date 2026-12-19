import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const root = style({ display: 'flex', flexDirection: 'column', gap: theme.space[2] });

export const table = style({
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: theme.size.md,
  fontVariantNumeric: 'tabular-nums',
});

const CELL = {
  height: '2rem',
  padding: `0 ${theme.space[2]}`,
  borderBottom: `1px solid ${theme.color.line.subtle}`,
  textAlign: 'right',
  whiteSpace: 'nowrap',
  selectors: {
    '&:first-child': { paddingInlineStart: 0, textAlign: 'left' },
    '&:last-child': { paddingInlineEnd: 0 },
  },
} as const;

export const head = style({
  ...CELL,
  borderBottomColor: theme.color.line.strong,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.medium,
});

/** A long name breaks before the table runs past its part. */
export const name = style({
  ...CELL,
  whiteSpace: 'normal',
  fontWeight: theme.weight.regular,
});

/** The run picked, the last column where there is one, is dimmer than all runs'. */
export const value = style({
  ...CELL,
  color: theme.color.text.primary,
  selectors: {
    ...CELL.selectors,
    [`${table}[data-run] &:last-child`]: { paddingInlineEnd: 0, color: theme.color.text.secondary },
  },
});

/** The total's cells, over the cells' own. */
export const total = style({ borderBottom: 0, fontWeight: theme.weight.semibold });

export const swatch = style({
  display: 'inline-block',
  width: theme.space[2],
  height: theme.space[2],
  marginInlineEnd: theme.space[2],
  borderRadius: theme.radius.sm,
});

/** An enemy's role, in the swatch's place. */
export const role = style({
  display: 'inline-block',
  marginInlineEnd: theme.space[2],
  verticalAlign: '-1px',
});

export const bar = style({
  display: 'flex',
  gap: '1px',
  height: theme.space[2],
  marginBlockStart: theme.space[1],
  borderRadius: theme.radius.sm,
  overflow: 'hidden',
});
