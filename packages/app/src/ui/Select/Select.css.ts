import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { box } from '../Control.css';

export const root = style({});

export const trigger = style([
  box,
  {
    justifyContent: 'space-between',
    gap: theme.space[2],
    padding: `0 ${theme.space[2]} 0 ${theme.space[3]}`,
    font: 'inherit',
    textAlign: 'left',
    cursor: 'pointer',
    selectors: {
      [`${root}[data-invalid] &`]: { borderColor: theme.color.feedback.danger },
      '&[data-disabled]': { cursor: 'not-allowed' },
    },
  },
]);

export const value = style({
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  selectors: { '&[data-placeholder]': { color: theme.color.text.muted } },
});
