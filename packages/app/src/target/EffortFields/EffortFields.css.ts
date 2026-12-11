import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** As many columns of fields as fit, as the combat settings beside them have. */
export const fields = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(11rem, 1fr))',
  alignItems: 'start',
  gap: theme.space[4],
});
