import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/**
 * A plain table as the landing page's panels draw them: muted small headers over ruled rows, its
 * first and last cells flush with the panel's padding.
 */
export const ruled = style({
  width: `calc(100% - 2 * ${theme.space[5]})`,
  margin: `${theme.space[1]} ${theme.space[5]} ${theme.space[2]}`,
  borderCollapse: 'collapse',
  fontSize: theme.size.base,
});

/** A cell of numbers, on the right. */
export const numeric = style({});

globalStyle(`${ruled} :is(th, td)`, {
  height: '36px',
  padding: `0 ${theme.space[3]}`,
  borderBottom: `1px solid ${theme.color.line.subtle}`,
  textAlign: 'left',
  fontWeight: theme.weight.regular,
  verticalAlign: 'middle',
});

globalStyle(`${ruled} :is(th, td)${numeric}`, { textAlign: 'right' });

globalStyle(`${ruled} thead th`, {
  height: theme.control.sm,
  borderBottomColor: theme.color.line.strong,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.medium,
  whiteSpace: 'nowrap',
});

globalStyle(`${ruled} tr > :first-child`, { paddingLeft: 0 });
globalStyle(`${ruled} tr > :last-child`, { paddingRight: 0 });
globalStyle(`${ruled} tbody tr:last-child > *`, { borderBottom: 0 });

globalStyle(`${ruled} tfoot > tr > *`, {
  borderTop: `1px solid ${theme.color.line.strong}`,
  borderBottom: 0,
  fontWeight: theme.weight.semibold,
});
