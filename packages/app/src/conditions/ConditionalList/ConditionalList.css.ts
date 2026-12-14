import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const list = style({ display: 'flex', flexDirection: 'column' });

const RULED = { borderBottom: `1px solid ${theme.color.line.default}` };

/** What a row's control sets, and Turn all on and Turn all off, over the rows. */
export const all = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.space[2],
  padding: `${theme.space[3]} ${theme.space[5]}`,
  ...RULED,
});

export const lead = style({
  flex: 1,
  minWidth: 0,
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
});

export const empty = style({ padding: `${theme.space[4]} ${theme.space[5]}`, ...RULED });

/** A module that counts a status on the target: what it needs, and a way to the target. */
export const status = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: `${theme.space[2]} ${theme.space[4]}`,
  margin: `${theme.space[3]} ${theme.space[5]}`,
  padding: `${theme.space[3]} ${theme.space[4]}`,
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.md,
  background: theme.color.surface.raised,
});

export const statusText = style({
  flex: '1 1 20rem',
  margin: 0,
  color: theme.color.text.secondary,
});

/** Kills elsewhere and casts, one over the other, under the rows whose stacks they earn again. */
export const rates = style({
  display: 'grid',
  gap: theme.space[4],
  maxWidth: '40rem',
  padding: `${theme.space[4]} ${theme.space[5]}`,
});
