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

/** A switch has no label above it: it sits beside the boxes of the fields in its row, not their labels. */
export const switchCell = style({
  display: 'flex',
  alignItems: 'center',
  minHeight: theme.control.md,
  marginTop: `calc(${theme.size.md} * ${theme.leading.normal} + ${theme.space[1]})`,
  '@media': { [TOUCH]: { minHeight: `calc(${theme.control.lg} + 2px)` } },
});
