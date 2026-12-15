import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { TOUCH } from '../Control.css';

/** A switch in a field's box row, as tall as the boxes beside it. */
export const box = style({
  display: 'flex',
  alignItems: 'center',
  minHeight: theme.control.md,
  '@media': { [TOUCH]: { minHeight: `calc(${theme.control.lg} + 2px)` } },
});
