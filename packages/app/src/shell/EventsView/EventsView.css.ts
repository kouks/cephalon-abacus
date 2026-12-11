import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const count = style({ color: theme.color.text.muted });

/** How many are shown, at the row's end. */
export const words = style({
  marginInlineStart: 'auto',
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
});
