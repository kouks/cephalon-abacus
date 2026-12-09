import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const controls = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'end',
  gap: theme.space[3],
});

/** As tall as the fields beside it, the bar centred on them rather than on their labels. */
export const progress = style({
  flex: '1 1 12rem',
  minHeight: theme.control.md,
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
});

/** Expected value's line, beside the strategy rather than at the foot of the row. */
export const note = style({
  alignSelf: 'center',
  color: theme.color.text.muted,
  fontSize: theme.size.md,
});
