import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { focusRing, TOUCH } from '../Control.css';

export const root = style({
  display: 'inline-flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.space[2],
});

export const group = style({
  display: 'inline-flex',
  flexWrap: 'wrap',
  gap: '2px',
  padding: '3px',
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.lg,
  background: theme.color.surface.ground,
});

/** The chosen segment has a lighter fill, primary text and an edge, so colour isn't the only sign. */
export const segment = style([
  focusRing,
  {
    height: theme.control.sm,
    padding: `0 ${theme.space[3]}`,
    border: 0,
    borderRadius: theme.radius.sm,
    background: 'transparent',
    color: theme.color.text.muted,
    font: 'inherit',
    cursor: 'pointer',
    transition: `background-color ${theme.motion.fast} ease`,
    selectors: {
      '&[data-hovered]': { color: theme.color.text.primary },
      '&[data-selected]': {
        background: theme.color.surface.selected,
        boxShadow: `inset 0 0 0 1px ${theme.color.line.control}`,
        color: theme.color.text.primary,
        fontWeight: theme.weight.medium,
      },
      '&[data-disabled]': { cursor: 'not-allowed', color: theme.color.text.muted },
    },
    '@media': { [TOUCH]: { height: theme.control.lg } },
  },
]);

export const reason = style({ color: theme.color.text.muted, fontSize: theme.size.sm });
