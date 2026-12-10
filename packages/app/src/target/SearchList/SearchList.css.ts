import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { NARROW } from '../StepColumns/StepColumns.css';

export const searchList = style({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minHeight: 0,
});

export const search = style({ padding: `${theme.space[3]} ${theme.space[4]} ${theme.space[2]}` });

// Its search as wide as the column, past a field's usual cap.
globalStyle(`${search} > *`, { maxWidth: 'none' });

export const empty = style({ padding: theme.space[4] });

/**
 * The list fills its column's height and scrolls in it; stacked, it stops at 360px, so a long
 * faction doesn't push the dialog's footer away.
 */
export const list = style({
  flex: 1,
  minHeight: 0,
  overflowY: 'auto',
  scrollbarWidth: 'thin',
  '@media': { [NARROW]: { maxHeight: '360px' } },
});
