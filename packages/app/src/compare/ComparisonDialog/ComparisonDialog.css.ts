import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The builds, then the name, apart. */
export const fields = style({ display: 'flex', flexDirection: 'column', gap: theme.space[4] });

export const group = style({ display: 'flex', flexDirection: 'column', gap: theme.space[1] });

/** Two columns of boxes, one on a narrow screen. */
export const boxes = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 14rem), 1fr))',
  columnGap: theme.space[4],
});
