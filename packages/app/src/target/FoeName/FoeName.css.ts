import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const foe = style({
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[2],
  color: theme.color.text.primary,
  whiteSpace: 'nowrap',
});
