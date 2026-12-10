import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The capacity meter, and the problems button beside it. */
export const capacity = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-end',
  gap: theme.space[4],
});

export const problems = style({
  margin: 0,
  paddingLeft: theme.space[4],
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
});

export const meter = style({
  flex: '1 1 320px',
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[2],
  maxWidth: '640px',
});

export const meterHead = style({
  display: 'flex',
  alignItems: 'baseline',
  gap: theme.space[3],
  color: theme.color.text.secondary,
});

export const value = style({ color: theme.color.text.primary, fontVariantNumeric: 'tabular-nums' });

export const over = style([value, { color: theme.color.feedback.danger }]);

export const forma = style({ marginLeft: 'auto', color: theme.color.text.muted });

export const track = style({
  height: theme.space[1],
  borderRadius: theme.radius.sm,
  background: theme.color.surface.raised,
  overflow: 'hidden',
});

export const fill = style({
  display: 'block',
  height: '100%',
  background: theme.color.accent.base,
});

export const fillOver = style([fill, { background: theme.color.feedback.danger }]);
