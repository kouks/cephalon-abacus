import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { REDUCED_MOTION, TOUCH } from '../Control.css';

export const root = style({ display: 'flex', flexDirection: 'column', gap: '2px' });

export const button = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.space[2],
  minHeight: theme.control.sm,
  color: theme.color.text.primary,
  cursor: 'pointer',
  selectors: { '&[data-disabled]': { cursor: 'not-allowed', color: theme.color.text.muted } },
  '@media': { [TOUCH]: { minHeight: theme.control.lg } },
});

export const track = style({
  display: 'flex',
  alignItems: 'center',
  flex: 'none',
  width: '34px',
  height: '20px',
  boxSizing: 'border-box',
  padding: '2px',
  border: `1px solid ${theme.color.line.control}`,
  borderRadius: '10px',
  background: theme.color.surface.ground,
  transition: `background-color ${theme.motion.fast} ease`,
  selectors: {
    [`${button}[data-selected] &`]: {
      borderColor: theme.color.accent.base,
      background: theme.color.accent.base,
    },
    [`${button}[data-focus-visible] &`]: {
      outline: `${theme.focus.width} solid ${theme.color.accent.base}`,
      outlineOffset: theme.focus.offset,
    },
    [`${button}[data-disabled] &`]: {
      borderColor: theme.color.line.strong,
      background: theme.color.surface.panel,
    },
  },
});

/** The knob moves, so on and off differ by more than colour. */
export const thumb = style({
  width: '14px',
  height: '14px',
  borderRadius: '50%',
  background: theme.color.text.muted,
  transition: `transform ${theme.motion.fast} ${theme.motion.ease}`,
  selectors: {
    [`${button}[data-selected] &`]: {
      transform: 'translateX(14px)',
      background: theme.color.accent.on,
    },
  },
  '@media': { [REDUCED_MOTION]: { transition: 'none' } },
});

export const notes = style({ paddingLeft: '42px' });
