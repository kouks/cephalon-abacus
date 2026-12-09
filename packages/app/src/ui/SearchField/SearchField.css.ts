import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { TOUCH } from '../Control.css';

export const root = style({});

/** The browser's own clear button: the field has its own. */
export const input = style({
  selectors: { '&::-webkit-search-cancel-button': { appearance: 'none' } },
});

export const icon = style({
  display: 'flex',
  paddingLeft: theme.space[3],
  color: theme.color.text.muted,
});

export const clear = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  alignSelf: 'stretch',
  width: theme.control.sm,
  padding: 0,
  border: 0,
  borderRadius: theme.radius.sm,
  background: 'transparent',
  color: theme.color.text.muted,
  cursor: 'pointer',
  selectors: {
    '&[data-hovered]': { color: theme.color.text.primary },
    [`${root}[data-empty] &`]: { visibility: 'hidden' },
  },
  '@media': { [TOUCH]: { width: theme.control.lg } },
});
