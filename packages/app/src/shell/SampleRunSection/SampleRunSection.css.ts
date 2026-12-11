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

export const actions = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.space[2],
  marginInlineStart: 'auto',
});

export const body = style({ display: 'flex', flexDirection: 'column', gap: theme.space[3] });

export const note = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: `${theme.space[1]} ${theme.space[4]}`,
  margin: 0,
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
});

export const picked = style({ color: theme.color.text.primary });

/** The events strip, in from the edges as far as a graph's plot is inside its panel. */
export const inset = style({ paddingInline: `calc(${theme.space[5]} + 1px)` });

export const templates = style({ display: 'flex', flexWrap: 'wrap', gap: theme.space[2] });

export const legend = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

export const key = style({ display: 'flex', alignItems: 'center', gap: theme.space[1] });

/** A line's sample beside its name: solid, or dashed as the line is. */
export const swatch = style({
  flex: 'none',
  width: '1rem',
  borderTop: '2px solid',
});

export const dashed = style([swatch, { borderTopStyle: 'dashed' }]);
