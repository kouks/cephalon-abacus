import { style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The title, menu and legend, and the bars' scale against the plot. */
export const label = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) auto',
  gap: theme.space[2],
  height: '100%',
});

export const main = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  minWidth: 0,
});

export const head = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.space[1],
});

export const legend = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

export const key = style({
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[2],
  color: theme.color.text.secondary,
});

export const name = style({ minWidth: 0, overflowWrap: 'anywhere' });

/** On one line, so a magnitude never wraps away from its digits. */
export const value = style({
  marginInlineStart: 'auto',
  color: theme.color.text.primary,
  whiteSpace: 'nowrap',
});

/** A scale's values, spread from the plot's top to its foot. */
export const ticks = style({
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  height: '100%',
  textAlign: 'right',
  fontSize: theme.size.xs,
});

const swatchBase = style({ flex: 'none', width: '0.75em' });

/** A bar's part a square, a line a stroke, solid or dashed as it is drawn. */
export const swatch = styleVariants({
  bar: [swatchBase, { height: '0.75em', background: 'currentColor' }],
  line: [swatchBase, { borderTop: '2px solid currentColor' }],
  dashed: [swatchBase, { borderTop: '2px dashed currentColor' }],
});
