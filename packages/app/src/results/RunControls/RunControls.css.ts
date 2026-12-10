import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const controls = style({
  display: 'flex',
  flexWrap: 'wrap',
  // Every control is one height, the labels inside them, so they share one centre line.
  alignItems: 'center',
  gap: theme.space[3],
});

export const progress = style({ flex: '1 1 12rem' });

/** Expected value's line, beside the strategy rather than at the foot of the row. */
export const note = style({
  alignSelf: 'center',
  color: theme.color.text.muted,
  fontSize: theme.size.md,
});
