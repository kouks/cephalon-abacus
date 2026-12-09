import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

export const slot = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  width: '152px',
});

/** Lit while a mod is dragged over it. */
export const zone = style({
  borderRadius: theme.radius.card,
  outline: `${theme.focus.width} dashed transparent`,
  outlineOffset: '3px',
  selectors: {
    '&[data-drop-target]': { outlineColor: theme.color.accent.base },
  },
});

export const button = style([
  focusRing,
  {
    display: 'block',
    padding: 0,
    border: 0,
    background: 'none',
    borderRadius: theme.radius.card,
    cursor: 'pointer',
    color: theme.color.text.muted,
    transition: `transform ${theme.motion.fast} ${theme.motion.ease}`,
    selectors: { '&[data-pressed]': { transform: 'scale(0.97)' } },
    '@media': { '(prefers-reduced-motion: reduce)': { transition: 'none' } },
  },
]);

/** A mod that is wrong here has a danger outline, and its reason in words under it. */
export const problemButton = style([
  button,
  { outline: `${theme.focus.width} solid ${theme.color.feedback.danger}`, outlineOffset: '2px' },
]);

export const empty = style({
  position: 'relative',
  width: '152px',
  height: '200px',
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: theme.space[2],
  border: `1px dashed ${theme.color.line.control}`,
  borderRadius: theme.radius.card,
  selectors: { [`${button}[data-hovered] &`]: { background: theme.color.surface.hover } },
});

export const corner = style({
  position: 'absolute',
  top: theme.space[2],
  right: theme.space[2],
  fontSize: theme.size.lg,
});

/** The problem on the left, and the remove button always on the right. */
export const foot = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-end',
  gap: theme.space[1],
  minHeight: theme.control.md,
});

export const problem = style({
  marginRight: 'auto',
  color: theme.color.feedback.danger,
  fontSize: theme.size.sm,
});
