import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The search and switch on top, the list under them, which scrolls; a screen's width on a phone. */
export const popover = style({
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  width: `min(416px, calc(100vw - 2 * ${theme.space[4]}))`,
  padding: theme.space[1],
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.lg,
  background: theme.color.surface.raised,
  boxShadow: `0 8px 24px ${theme.color.overlay.shadow}`,
});

/** The search and the switch, the switch under it where a phone's 44px segments leave it too little. */
export const head = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.space[2],
  padding: `${theme.space[1]} ${theme.space[1]} ${theme.space[2]}`,
});

// The search takes the room the switch leaves, past a field's usual cap, and its placeholder whole.
globalStyle(`${head} > :first-child`, { flex: '1 1 12rem', minWidth: 0, maxWidth: 'none' });

export const list = style({ flex: 1, minHeight: 0, overflowY: 'auto', scrollbarWidth: 'thin' });

/** The gem and the colour, the colour cut short where the field is narrow. */
export const value = style({
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[2],
  minWidth: 0,
  overflow: 'hidden',
  whiteSpace: 'nowrap',
});

export const colour = style({ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' });
