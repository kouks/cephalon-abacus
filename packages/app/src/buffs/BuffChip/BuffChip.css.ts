import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The name and remove on the first row, whatever wraps under them, so remove stays top right. */
export const chip = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) auto',
  alignItems: 'center',
  columnGap: theme.space[2],
  padding: `${theme.space[2]} ${theme.space[2]} ${theme.space[2]} ${theme.space[3]}`,
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.md,
  background: theme.color.surface.raised,
});

export const name = style({ color: theme.color.text.primary, fontSize: theme.size.md });

export const gives = style({
  gridColumn: '1 / -1',
  margin: 0,
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
});

/** The strength field, the element and the stacks, side by side, wrapping where the chip is narrow. */
export const controls = style({
  gridColumn: '1 / -1',
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.space[3],
  marginTop: theme.space[2],
});

export const field = style({ width: '9rem' });

/** Override, level with the strength's box under its label. */
export const override = style({
  alignSelf: 'flex-end',
  display: 'flex',
  alignItems: 'center',
  minHeight: theme.control.md,
});
