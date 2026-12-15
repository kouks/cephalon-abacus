import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const fired = style({
  display: 'grid',
  gridTemplateColumns: 'auto 1fr',
  gap: `${theme.space[1]} ${theme.space[4]}`,
  margin: `0 0 10px`,
  fontSize: theme.size.md,
  lineHeight: '20px',
});

/** A term and its value, each a cell of the list's grid. */
export const term = style({ display: 'contents' });

globalStyle(`${term} dt`, { color: theme.color.text.muted });
globalStyle(`${term} dd`, { margin: 0, fontVariantNumeric: 'tabular-nums' });

export const chips = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: '6px',
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A switch the shot fired without: outlined, where one it had is washed in the accent. */
export const chip = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  height: '24px',
  padding: `0 ${theme.space[2]}`,
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.sm,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  whiteSpace: 'nowrap',
});

export const met = style([
  chip,
  {
    borderColor: 'transparent',
    background: theme.color.accent.wash,
    color: theme.color.accent.onWash,
  },
]);

export const stacks = style({ fontVariantNumeric: 'tabular-nums' });
