import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The enemy's setup and the effort, in the columns' last track. */
export const setup = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[5],
  minWidth: 0,
});

export const part = style({ display: 'flex', flexDirection: 'column', gap: theme.space[2] });

/** As a column's title is. */
export const title = style({
  margin: 0,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.semibold,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});

export const clem = style({ display: 'flex', flexDirection: 'column', gap: theme.space[4] });

export const stats = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[2],
  margin: 0,
});

export const stat = style({ display: 'flex', flexDirection: 'column' });

export const term = style({ color: theme.color.text.secondary, fontSize: theme.size.sm });

/** A stat's value, and the armor's switch under it. */
export const value = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: theme.space[1],
  margin: 0,
});

/** What the target comes to, on the left of the buttons. */
export const summary = style({
  flex: 1,
  margin: 0,
  alignSelf: 'center',
  color: theme.color.text.secondary,
});
