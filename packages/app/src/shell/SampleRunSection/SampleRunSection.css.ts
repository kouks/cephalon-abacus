import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The band's part under the runs: the run picked, flush, as wide as the band, its rows padded inside. */
export const section = style({ display: 'flex', flexDirection: 'column', minWidth: 0 });

/** "Run 57", what it was, and the cards that pick it at the end. */
export const header = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: `${theme.space[2]} ${theme.space[4]}`,
  padding: `${theme.space[3]} ${theme.space[5]}`,
});

/** A view keeps the width its graphs need, and scrolls sideways where the screen is narrower. */
export const scroll = style({ overflowX: 'auto' });

globalStyle(`${scroll} > *`, { minWidth: '60rem' });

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
