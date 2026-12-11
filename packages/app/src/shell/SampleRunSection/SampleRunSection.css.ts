import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The band's part under the runs: the run picked, flush, as wide as the band. */
export const section = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[3],
  padding: `${theme.space[4]} ${theme.space[5]} ${theme.space[5]}`,
  minWidth: 0,
});

/** "Run 57", what it was, and the cards that pick it at the end. */
export const header = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: `${theme.space[2]} ${theme.space[4]}`,
});

export const actions = style({ marginInlineStart: 'auto' });

/** The window's Select and its numbers, on one line. */
export const window = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: `${theme.space[2]} ${theme.space[3]}`,
});

export const figures = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.space[3],
  fontVariantNumeric: 'tabular-nums',
});

export const figure = style({ color: theme.color.text.primary, fontWeight: theme.weight.semibold });

export const muted = style({ color: theme.color.text.muted, fontSize: theme.size.sm });
