import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const form = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: theme.space[8],
});

export const fields = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[4],
  flex: '1 1 320px',
  maxWidth: '480px',
});

export const stats = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[3],
  margin: 0,
  padding: 0,
  border: 0,
});

export const legend = style({
  marginBottom: theme.space[2],
  padding: 0,
  color: theme.color.text.primary,
  fontWeight: theme.weight.semibold,
});

/** A stat's picker and its value, in columns that line up from row to row. */
export const stat = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
  alignItems: 'start',
  gap: theme.space[3],
});

export const preview = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: theme.space[4],
  width: '200px',
});

export const notes = style({ display: 'flex', flexDirection: 'column', gap: theme.space[1] });

export const notesTitle = style({
  margin: 0,
  fontSize: theme.size.md,
  fontWeight: theme.weight.semibold,
});

export const list = style({
  margin: 0,
  paddingLeft: theme.space[4],
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
});
