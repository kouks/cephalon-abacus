import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const view = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  paddingBlock: theme.space[3],
});

export const note = style({ margin: 0, color: theme.color.text.muted, fontSize: theme.size.sm });
