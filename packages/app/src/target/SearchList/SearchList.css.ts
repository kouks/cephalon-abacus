import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { NARROW } from '../StepColumns/StepColumns.css';

export const searchList = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[2],
  minHeight: 0,
});

// Its search as wide as the list under it, past a field's usual cap.
globalStyle(`${searchList} > *`, { maxWidth: 'none' });

/**
 * The list fills its column's height, or less where it has fewer items, and scrolls inside its
 * border; stacked, it stops at 360px, so a long faction doesn't push the dialog's footer away.
 */
export const list = style({
  minHeight: 0,
  overflow: 'auto',
  '@media': { [NARROW]: { maxHeight: '360px' } },
  padding: theme.space[1],
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.lg,
  background: theme.color.surface.raised,
});
