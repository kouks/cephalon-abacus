import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const searchList = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[2],
  minHeight: 0,
});

// Its search as wide as the list under it, past a field's usual cap.
globalStyle(`${searchList} > *`, { maxWidth: 'none' });

/** The list scrolls inside its border, so a long faction doesn't push the dialog's footer away. */
export const list = style({
  maxHeight: '360px',
  overflow: 'auto',
  padding: theme.space[1],
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.lg,
  background: theme.color.surface.raised,
});
