import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing, TOUCH } from '@/ui/Control.css';

/** "Builds", "Comparisons": small and muted over their rows. */
export const heading = style({
  margin: 0,
  padding: `${theme.space[2]} ${theme.space[2]} ${theme.space[1]}`,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.regular,
});

export const list = style({ margin: 0, padding: 0, listStyle: 'none' });

/** A name, which takes the room left, and its two buttons at the row's end. */
export const row = style({
  display: 'flex',
  alignItems: 'center',
  minWidth: 0,
  paddingRight: theme.space[1],
  borderRadius: theme.radius.sm,
  selectors: { '&:hover': { background: theme.color.surface.selected } },
});

export const name = style([
  focusRing,
  {
    display: 'flex',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
    minHeight: '40px',
    boxSizing: 'border-box',
    padding: `6px ${theme.space[2]}`,
    border: 0,
    borderRadius: theme.radius.sm,
    background: 'transparent',
    color: theme.color.text.secondary,
    font: 'inherit',
    textAlign: 'start',
    cursor: 'pointer',
    selectors: { '&[data-hovered], &[data-focus-visible]': { color: theme.color.text.primary } },
    '@media': { [TOUCH]: { minHeight: theme.control.lg } },
  },
]);

/** Two lines at most, then cut; a long word with no spaces breaks rather than overflows. */
export const text = style({
  maxHeight: 'calc(2em * 1.45)',
  overflow: 'hidden',
  lineHeight: 1.45,
  overflowWrap: 'anywhere',
});
