import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const errors = style({
  margin: `${theme.space[4]} 0 0`,
  paddingLeft: theme.space[4],
  color: theme.color.feedback.danger,
});

/** The form, and Your rivens beside it: under it, where there is no room. */
export const layout = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: theme.space[8],
});

export const main = style({ flex: '1 1 600px', minWidth: 0 });

export const yours = style({
  flex: '0 1 260px',
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[4],
});

export const head = style({ display: 'flex', alignItems: 'center', gap: theme.space[3] });

export const title = style({
  margin: 0,
  marginRight: 'auto',
  fontSize: theme.size.md,
  fontWeight: theme.weight.semibold,
});

export const none = style({ margin: 0, color: theme.color.text.secondary });

export const list = style({
  margin: 0,
  padding: 0,
  listStyle: 'none',
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[6],
});

/** A card, its buttons under it. */
export const riven = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.space[2],
  width: '240px',
});

/** The drop target, and under it what was read off the screenshot, above the stats. */
export const screenshot = style({ display: 'flex', flexDirection: 'column', gap: theme.space[3] });

export const note = style({
  margin: 0,
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
});
