import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

export const modded = style({ color: theme.color.accent.text, fontWeight: theme.weight.semibold });

/** Base → modded as one button, as FactorName's name is. */
export const button = style([
  focusRing,
  {
    padding: 0,
    border: 'none',
    background: 'none',
    color: 'inherit',
    font: 'inherit',
    fontVariantNumeric: 'inherit',
    cursor: 'help',
  },
]);

/** The modded number alone dotted underneath, as a word with a note. */
export const noted = style([
  modded,
  { textDecoration: `underline dotted ${theme.color.text.muted}`, textUnderlineOffset: '3px' },
]);

/** The blocks, further apart than the rows in one, so each sum reads with those above it (ABA-633). */
export const sums = style({
  display: 'grid',
  gap: theme.space[4],
  width: '20rem',
  maxWidth: '100%',
  paddingBlock: theme.space[1],
  fontSize: theme.size.sm,
  fontVariantNumeric: 'tabular-nums',
});

export const row = style({
  display: 'flex',
  justifyContent: 'space-between',
  gap: theme.space[4],
  paddingBlock: '2px',
});

/** A source's name, its note muted after it, wrapping under it where they don't fit. */
export const name = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'baseline',
  columnGap: theme.space[2],
  minWidth: 0,
});

export const note = style({ color: theme.color.text.muted });

export const amount = style({ flex: 'none' });

/** The ruled line under a block's rows: the sum written out, and what it comes to. */
export const sum = style([
  row,
  {
    marginBlockStart: theme.space[1],
    paddingBlockStart: theme.space[1],
    borderTop: `1px solid ${theme.color.line.strong}`,
  },
]);

export const written = style({ color: theme.color.text.secondary });

export const between = style([amount, { fontWeight: theme.weight.semibold }]);

export const result = style([amount, modded]);
