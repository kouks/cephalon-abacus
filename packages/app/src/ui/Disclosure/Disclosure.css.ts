import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { focusRing, REDUCED_MOTION, TOUCH } from '../Control.css';

export const disclosure = style({ display: 'flex', flexDirection: 'column' });

export const trigger = style([
  focusRing,
  {
    display: 'inline-flex',
    alignItems: 'center',
    gap: theme.space[1],
    alignSelf: 'flex-start',
    minHeight: theme.control.sm,
    padding: `0 ${theme.space[1]}`,
    border: 0,
    borderRadius: theme.radius.sm,
    background: 'transparent',
    color: theme.color.accent.text,
    font: 'inherit',
    cursor: 'pointer',
    selectors: { '&[data-hovered]': { color: theme.color.accent.hover } },
    '@media': { [TOUCH]: { minHeight: theme.control.lg } },
  },
]);

/** The chevron turns to point down once open. */
export const chevron = style({
  display: 'flex',
  transition: `transform ${theme.motion.fast} ${theme.motion.ease}`,
  selectors: { [`${disclosure}[data-expanded] &`]: { transform: 'rotate(90deg)' } },
  '@media': { [REDUCED_MOTION]: { transition: 'none' } },
});

export const panel = style({ paddingTop: theme.space[2] });
