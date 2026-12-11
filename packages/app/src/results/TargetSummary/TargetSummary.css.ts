import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const summary = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.space[3],
});

/** The title line, and the enemy's stats under it. */
export const lines = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  minWidth: 0,
});

/** The enemy and how the build fights it, on one title line: centred, as the checkbox's box has no baseline. */
export const text = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  columnGap: theme.space[3],
  minWidth: 0,
});

export const target = style({
  color: theme.color.text.primary,
  fontSize: theme.size.lg,
  fontWeight: theme.weight.semibold,
});

export const effort = style({ color: theme.color.text.secondary, fontSize: theme.size.md });

export const stats = style({
  margin: 0,
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
});
