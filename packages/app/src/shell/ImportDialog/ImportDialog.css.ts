import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const table = style({
  width: '100%',
  borderCollapse: 'collapse',
  fontVariantNumeric: 'tabular-nums',
  textAlign: 'left',
});

globalStyle(`${table} th, ${table} td`, {
  padding: `${theme.space[2]} ${theme.space[3]}`,
  borderBottom: `1px solid ${theme.color.line.default}`,
});

/** A slot the screenshot leaves as it is. */
export const same = style({ color: theme.color.text.secondary });

export const note = style({
  margin: `${theme.space[4]} 0 0`,
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
});
