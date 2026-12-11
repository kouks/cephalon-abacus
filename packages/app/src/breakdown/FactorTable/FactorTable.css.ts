import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const chain = style({ display: 'flex', flexDirection: 'column', minWidth: 0 });

export const heading = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'baseline',
  justifyContent: 'space-between',
  gap: `${theme.space[1]} ${theme.space[4]}`,
});

export const title = style({
  margin: 0,
  fontFamily: theme.font.display,
  fontSize: theme.size.base,
  fontWeight: theme.weight.semibold,
  lineHeight: '28px',
});

export const hint = style({ margin: 0, color: theme.color.text.muted, fontSize: theme.size.sm });

/** Many types scroll sideways rather than squeeze. */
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
  minWidth: '40rem',
  borderCollapse: 'collapse',
  fontSize: theme.size.md,
  lineHeight: '18px',
  fontVariantNumeric: 'tabular-nums',
});

globalStyle(`${table} th, ${table} td`, {
  height: '48px',
  padding: `0 ${theme.space[3]}`,
  verticalAlign: 'middle',
  textAlign: 'right',
  fontWeight: theme.weight.regular,
});

globalStyle(`${table} :is(th, td):first-child`, { paddingInlineStart: 0, textAlign: 'left' });
globalStyle(`${table} :is(th, td):nth-child(2)`, { textAlign: 'left' });
globalStyle(`${table} :is(th, td):last-child`, { paddingInlineEnd: 0 });
globalStyle(`${table} tbody :is(th, td)`, { borderBottom: `1px solid ${theme.color.line.subtle}` });

globalStyle(`${table} thead th`, {
  height: '32px',
  borderBottom: `1px solid ${theme.color.line.strong}`,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.medium,
  whiteSpace: 'nowrap',
});

globalStyle(`${table} thead th:first-child`, { width: '17%' });
globalStyle(`${table} thead th:nth-child(2)`, { width: '31%' });
globalStyle(`${table} thead th:last-child`, { width: '13%' });

globalStyle(`${table} tfoot :is(th, td)`, {
  borderTop: `1px solid ${theme.color.line.subtle}`,
  fontWeight: theme.weight.semibold,
});

globalStyle(`${table} tfoot tr:first-child :is(th, td)`, {
  borderTopColor: theme.color.line.strong,
});

export const swatch = style({
  display: 'inline-block',
  width: '8px',
  height: '8px',
  marginInlineEnd: '6px',
  borderRadius: '2px',
});

export const value = style({ display: 'block' });

export const sofar = style({
  display: 'block',
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  lineHeight: '16px',
});

/** The chain's own words and the damage so far, beside a module's name and the type's numbers. */
export const plain = style({ color: theme.color.text.muted });

export const ones = style({
  margin: `${theme.space[3]} 0 0`,
  color: theme.color.text.muted,
  fontSize: theme.size.md,
  lineHeight: '20px',
});

export const onesLead = style({ color: theme.color.text.secondary });
