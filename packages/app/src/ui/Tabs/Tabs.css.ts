import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { focusRing, TOUCH } from '../Control.css';

export const tabs = style({ display: 'flex', flexDirection: 'column', gap: theme.space[4] });

export const list = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.space[1],
  borderBottom: `1px solid ${theme.color.line.default}`,
});

/** The chosen tab has primary text and an accent rule under it. */
export const tab = style([
  focusRing,
  {
    display: 'flex',
    alignItems: 'center',
    height: theme.control.md,
    padding: `0 ${theme.space[3]}`,
    marginBottom: '-1px',
    borderBottom: '2px solid transparent',
    color: theme.color.text.muted,
    cursor: 'pointer',
    selectors: {
      '&[data-hovered]': { color: theme.color.text.primary },
      '&[data-selected]': {
        borderBottomColor: theme.color.accent.base,
        color: theme.color.text.primary,
        fontWeight: theme.weight.medium,
      },
      '&[data-disabled]': { cursor: 'not-allowed', color: theme.color.text.muted },
    },
    '@media': { [TOUCH]: { height: theme.control.lg } },
  },
]);

export const panel = style([focusRing, { borderRadius: theme.radius.sm }]);
