import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const errors = style({
  margin: `${theme.space[4]} 0 0`,
  paddingLeft: theme.space[4],
  color: theme.color.feedback.danger,
});

/** Under the form, ruled off from it. */
export const yours = style({
  marginTop: theme.space[8],
  paddingTop: theme.space[6],
  borderTop: `1px solid ${theme.color.line.default}`,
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
  flexWrap: 'wrap',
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

/** The drop target, and under it what was read off the screenshot, above the form. */
export const screenshot = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[3],
  marginBottom: theme.space[6],
});

export const note = style({
  margin: 0,
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
});
