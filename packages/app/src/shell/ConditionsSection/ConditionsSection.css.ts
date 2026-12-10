import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const section = style({ display: 'flex', flexDirection: 'column', gap: theme.space[3] });

/**
 * Its cards in up to four columns of at least 20rem, as the page has room, each card whole and a
 * short one under another, packed by height (ABA-254). Cards read down each column, then across.
 */
export const cards = style({
  columnWidth: '20rem',
  columnCount: 4,
  columnGap: theme.space[4],
});

globalStyle(`${cards} > *`, { breakInside: 'avoid', marginBlockEnd: theme.space[4] });

export const chips = style({ display: 'flex', flexDirection: 'column', gap: theme.space[2] });
