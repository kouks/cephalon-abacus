import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const waiting = style({ padding: theme.space[5] });

/** The shot, when and where, and its damage, on a line or two. */
export const head = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'baseline',
  gap: `2px ${theme.space[3]}`,
  padding: `14px ${theme.space[5]}`,
  borderBottom: `1px solid ${theme.color.line.default}`,
});

export const title = style({
  fontFamily: theme.font.display,
  fontWeight: theme.weight.semibold,
  fontSize: theme.size.lg,
  lineHeight: 1.3,
  color: theme.color.text.primary,
});

export const where = style({ flex: 1, minWidth: 0, color: theme.color.text.secondary });

export const damage = style({ whiteSpace: 'nowrap', color: theme.color.text.secondary });

/** Cards flush in the row, which scrolls sideways where there are many. */
export const pellets = style({
  display: 'flex',
  minHeight: '56px',
  borderBottom: `1px solid ${theme.color.line.default}`,
  overflowX: 'auto',
});

export const chain = style({ padding: `${theme.space[3]} ${theme.space[5]} 18px` });
