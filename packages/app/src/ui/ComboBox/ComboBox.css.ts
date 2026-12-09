import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { TOUCH } from '../Control.css';

export const open = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  alignSelf: 'stretch',
  width: theme.control.sm,
  padding: 0,
  border: 0,
  background: 'transparent',
  color: theme.color.text.muted,
  cursor: 'pointer',
  selectors: { '&[data-hovered]': { color: theme.color.text.primary } },
  '@media': { [TOUCH]: { width: theme.control.lg } },
});
