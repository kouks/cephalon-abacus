import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** As many columns of fields as fit, each at least as wide as a label and its value. */
export const fields = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(11rem, 1fr))',
  alignItems: 'start',
  gap: `${theme.space[4]} ${theme.space[4]}`,
});
