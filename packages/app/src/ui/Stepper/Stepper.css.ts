import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { TOUCH } from '../Control.css';

export const box = style({ width: 'fit-content' });

export const count = style({ width: '3ch', padding: 0, textAlign: 'right' });

export const most = style({ minWidth: '3ch', color: theme.color.text.muted });

export const step = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  alignSelf: 'stretch',
  width: theme.control.md,
  padding: 0,
  border: 0,
  background: 'transparent',
  color: theme.color.text.secondary,
  cursor: 'pointer',
  selectors: {
    '&[data-hovered]': { background: theme.color.surface.hover, color: theme.color.text.primary },
    '&[data-pressed]': { background: theme.color.surface.selected },
    '&[data-disabled]': {
      cursor: 'not-allowed',
      color: theme.color.line.control,
      background: 'transparent',
    },
  },
  '@media': { [TOUCH]: { width: theme.control.lg } },
});
