import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const lane = style({ position: 'absolute', inset: 0, overflow: 'hidden' });

const HEIGHT = '20px';

/** A stretch: what doesn't fit beside what is before it wraps to a line below, which is cut off. */
export const box = style({
  position: 'absolute',
  top: '3px',
  boxSizing: 'content-box',
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  columnGap: theme.space[1],
  height: HEIGHT,
  minWidth: '1px',
  overflow: 'hidden',
  borderRadius: theme.radius.sm,
  background: theme.color.surface.raised,
  boxShadow: `inset 0 0 0 1px ${theme.color.line.control}`,
  color: theme.color.text.primary,
  fontSize: theme.size.xs,
  fontWeight: theme.weight.semibold,
  lineHeight: HEIGHT,
  whiteSpace: 'nowrap',
});

export const name = style({ paddingInlineEnd: theme.space[1] });

/** The first on the line, as wide as nothing, so that a mark with no room for it wraps too. */
export const start = style({ width: 0, height: HEIGHT });
