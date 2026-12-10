import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** As wide as a number: a level of 9,999, a share of 100.5%. */
export const box = style({ width: 'fit-content' });

export const input = style({ flex: 'none', width: '9ch' });

/** A label in the box, before the value. */
export const inside = style({
  paddingLeft: theme.space[3],
  color: theme.color.text.secondary,
  fontSize: theme.size.md,
  whiteSpace: 'nowrap',
});
