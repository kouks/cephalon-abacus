import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** No wider than the firing mode's pick, where the card spans the band. */
export const group = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  maxWidth: '20rem',
});

/** The element, then its share, as wide as its number. */
export const fields = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) auto',
  gap: theme.space[2],
});
