import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const errors = style({ display: 'flex', flexDirection: 'column', gap: theme.space[1] });

export const error = style({
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  margin: 0,
  color: theme.color.feedback.danger,
  fontSize: theme.size.md,
});
