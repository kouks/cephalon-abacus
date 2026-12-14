import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { TOUCH } from '../Control.css';

export const radios = style({
  display: 'flex',
  flexDirection: 'column',
  selectors: { '&[data-orientation="horizontal"]': { flexDirection: 'row', gap: theme.space[4] } },
});

export const group = style({});

export const radio = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.space[2],
  minHeight: theme.control.sm,
  color: theme.color.text.primary,
  cursor: 'pointer',
  selectors: { '&[data-disabled]': { cursor: 'not-allowed', color: theme.color.text.muted } },
  '@media': { [TOUCH]: { minHeight: theme.control.lg } },
});

/** A ring; chosen, a thick accent ring, so it shows by shape as well as colour. */
export const dot = style({
  flex: 'none',
  width: '18px',
  height: '18px',
  boxSizing: 'border-box',
  border: `1px solid ${theme.color.line.control}`,
  borderRadius: '50%',
  background: theme.color.surface.ground,
  transition: `border-width ${theme.motion.fast} ${theme.motion.ease}`,
  selectors: {
    [`${radio}[data-hovered] &`]: { borderColor: theme.color.text.muted },
    [`${radio}[data-selected] &`]: { border: `5px solid ${theme.color.accent.base}` },
    [`${radio}[data-focus-visible] &`]: {
      outline: `${theme.focus.width} solid ${theme.color.accent.base}`,
      outlineOffset: theme.focus.offset,
    },
    [`${group}[data-invalid] &`]: { borderColor: theme.color.feedback.danger },
    [`${radio}[data-disabled] &`]: {
      borderColor: theme.color.line.strong,
      background: theme.color.surface.panel,
    },
  },
});

/** What follows an option's label: a combo's name after its input. */
export const detail = style({ color: theme.color.text.muted });
