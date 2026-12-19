import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { TOUCH } from '../Control.css';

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

/** In a table's cell: as wide as "33.3%", and lower, but as tall to a finger as any field. */
export const compact = style({
  width: '3.75rem',
  height: theme.control.sm,
  '@media': { [TOUCH]: { height: `calc(${theme.control.lg} + 2px)` } },
});

globalStyle(`${compact} > input`, { width: '100%', padding: `0 ${theme.space[2]}` });
