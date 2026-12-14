import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const body = style({ display: 'flex', flexDirection: 'column', gap: theme.space[4] });

/** Every firing mode's stats, capped in height, scrolling inside (ABA-399). */
export const scroll = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[5],
  maxHeight: '28rem',
  overflowY: 'auto',
  // Room for the scrollbar, off the values' edge.
  paddingInlineEnd: theme.space[2],
  outline: 'none',
  selectors: {
    '&:focus-visible': {
      outline: `${theme.focus.width} solid ${theme.color.accent.base}`,
      outlineOffset: theme.focus.offset,
    },
  },
});

/** A firing mode's name over its stats. */
export const mode = style({ display: 'flex', flexDirection: 'column', gap: theme.space[2] });

/** One column in the weapon's column; where the card spans the band, as many as fit, in order. */
export const stats = style({ columnWidth: '16rem', columnGap: theme.space[8], margin: 0 });

export const row = style({
  display: 'flex',
  justifyContent: 'space-between',
  gap: theme.space[4],
  breakInside: 'avoid',
  marginBlockEnd: theme.space[1],
  paddingBlock: theme.space[1],
  borderBottom: `1px solid ${theme.color.line.subtle}`,
});

export const label = style({ color: theme.color.text.secondary });

export const value = style({
  margin: 0,
  color: theme.color.text.primary,
  fontVariantNumeric: 'tabular-nums',
});

export const modded = style({ color: theme.color.accent.text, fontWeight: theme.weight.semibold });

/** A damage type, set in under the damage it is part of. */
export const part = style([row, { paddingInlineStart: theme.space[4], fontSize: theme.size.sm }]);
