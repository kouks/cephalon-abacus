import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The columns that pick the target, and its setup beside them while they fit, under them on a phone. */
export const body = style({ display: 'flex', flexWrap: 'wrap', gap: theme.space[6] });

/** Room for three columns of 14rem and their gaps: the kind, the faction and the enemy. */
export const columns = style({ flex: '1 1 44rem', minWidth: 0 });

export const setup = style({
  flex: '0 0 18rem',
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

export const value = style({ margin: 0 });

/** What the target comes to, on the left of the buttons. */
export const summary = style({
  flex: 1,
  margin: 0,
  alignSelf: 'center',
  color: theme.color.text.secondary,
});
