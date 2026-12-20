import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** On a phone, every control is at least 44px tall: the least a touch target may be. */
export const TOUCH = '(pointer: coarse)';

export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/**
 * Where motion is welcome. Motion under a selector of its own goes in here: `REDUCED_MOTION` on the
 * class alone is less specific, and wouldn't take it away.
 */
export const MOTION = '(prefers-reduced-motion: no-preference)';

/** The focus ring, on keyboard focus alone: React Aria sets `data-focus-visible`. */
export const focusRing = style({
  outline: 'none',
  selectors: {
    '&[data-focus-visible]': {
      outline: `${theme.focus.width} solid ${theme.color.accent.base}`,
      outlineOffset: theme.focus.offset,
    },
  },
});

/** A field: its label, its control, then its description or error. */
export const field = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  minWidth: 0,
  maxWidth: '320px',
});

export const label = style({ color: theme.color.text.secondary, fontSize: theme.size.md });

export const description = style({ color: theme.color.text.muted, fontSize: theme.size.sm });

export const error = style({ color: theme.color.feedback.danger, fontSize: theme.size.sm });

/** The box a value is typed in: an input, or the group of an input and its buttons. */
export const box = style({
  display: 'flex',
  alignItems: 'center',
  boxSizing: 'border-box',
  height: theme.control.md,
  border: `1px solid ${theme.color.line.control}`,
  borderRadius: theme.radius.md,
  background: theme.color.surface.ground,
  color: theme.color.text.primary,
  transition: `border-color ${theme.motion.fast} ease`,
  selectors: {
    '&[data-hovered]': { borderColor: theme.color.text.muted },
    '&[data-focus-within], &[data-focused]': {
      outline: `${theme.focus.width} solid ${theme.color.accent.base}`,
      outlineOffset: '-1px',
      borderColor: theme.color.accent.base,
    },
    '&[data-invalid]': { borderColor: theme.color.feedback.danger },
    '&[data-disabled]': {
      borderColor: theme.color.line.strong,
      background: theme.color.surface.panel,
      color: theme.color.text.muted,
    },
  },
  // What is tapped is inside the border, so the border goes on top of the 44px.
  '@media': { [TOUCH]: { height: `calc(${theme.control.lg} + 2px)` } },
});

const typing = {
  padding: `0 ${theme.space[3]}`,
  font: 'inherit',
  caretColor: theme.color.accent.base,
  '::placeholder': { color: theme.color.text.muted },
} as const;

/** An input that is its own box: a text field. */
export const textBox = style([box, typing, { width: '100%' }]);

/** The input inside a box of other parts: a number and its unit, a search and its clear button. */
export const input = style([
  typing,
  {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    border: 0,
    outline: 'none',
    background: 'transparent',
    color: 'inherit',
  },
]);

/** What follows a number in its box: `m`, `s`, `x`, `/4`. */
export const suffix = style({ paddingRight: theme.space[3], color: theme.color.text.muted });

/** Text for screen readers alone. */
export const hidden = style({
  position: 'absolute',
  width: '1px',
  height: '1px',
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
});
