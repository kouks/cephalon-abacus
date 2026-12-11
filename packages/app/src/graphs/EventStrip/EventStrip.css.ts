import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The lane's name, what its events add up to, and its menu, on one line. */
export const head = style({
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[2],
  minWidth: 0,
  height: '100%',
});

export const summary = style({
  flex: 1,
  minWidth: 0,
  overflow: 'hidden',
  color: theme.color.text.muted,
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

const mark = style({
  position: 'absolute',
  top: 0,
  bottom: 0,
  display: 'flex',
  alignItems: 'center',
  color: theme.color.text.secondary,
  fontSize: theme.size.xs,
  fontWeight: theme.weight.semibold,
  lineHeight: '16px',
  whiteSpace: 'nowrap',
});

/** An event at a moment: its glyph centred on it. */
export const marker = style([mark, { transform: 'translateX(-50%)' }]);

/** An event over a stretch: a band as long as it, its name and length in it where they fit. */
export const band = style([
  mark,
  {
    justifyContent: 'center',
    overflow: 'hidden',
    background: theme.color.surface.selected,
    textOverflow: 'ellipsis',
  },
]);
