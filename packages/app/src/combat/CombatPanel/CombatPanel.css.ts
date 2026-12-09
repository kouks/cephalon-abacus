import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { TOUCH } from '@/ui/Control.css';

/** As many columns of fields as fit, each at least as wide as a label and its value. */
export const fields = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(11rem, 1fr))',
  alignItems: 'start',
  gap: `${theme.space[4]} ${theme.space[4]}`,
});

/** A switch in a field's box row, as tall as the boxes beside it. */
export const switchBox = style({
  display: 'flex',
  alignItems: 'center',
  minHeight: theme.control.md,
  '@media': { [TOUCH]: { minHeight: `calc(${theme.control.lg} + 2px)` } },
});
