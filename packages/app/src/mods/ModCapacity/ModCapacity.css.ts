import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The capacity meter in a line, and the problems button after it. */
export const capacity = style({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[4],
});

export const problems = style({
  margin: 0,
  paddingLeft: theme.space[4],
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
});

/** Capacity, what is used of it, its track filling the line, and the Forma. */
export const meter = style({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[4],
  color: theme.color.text.secondary,
  whiteSpace: 'nowrap',
});

export const value = style({
  color: theme.color.text.primary,
  fontWeight: theme.weight.medium,
  fontVariantNumeric: 'tabular-nums',
});

export const over = style([value, { color: theme.color.feedback.danger }]);

export const forma = style({ color: theme.color.text.secondary });

export const track = style({
  flex: 1,
  minWidth: '2.5rem',
  height: theme.space[1],
  borderRadius: theme.radius.sm,
  background: theme.color.line.strong,
  overflow: 'hidden',
});

export const fill = style({
  display: 'block',
  height: '100%',
  background: theme.color.accent.base,
});

export const fillOver = style([fill, { background: theme.color.feedback.danger }]);
