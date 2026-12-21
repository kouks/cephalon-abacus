import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const pips = style({ display: 'flex', gap: theme.space[2] });

export const group = style({ display: 'flex', gap: '3px' });

export const pip = style({
  width: '10px',
  height: '6px',
  borderRadius: '1px',
  background: theme.color.line.control,
  selectors: {
    '&[data-state="done"]': { background: theme.color.accent.base },
    '&[data-state="current"]': {
      background: 'none',
      boxShadow: `inset 0 0 0 1.5px ${theme.color.accent.base}`,
    },
  },
});
