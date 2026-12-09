import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const row = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) auto',
  alignItems: 'center',
  gap: `${theme.space[1]} ${theme.space[3]}`,
  paddingBlock: theme.space[2],
  borderTop: `1px solid ${theme.color.line.subtle}`,
});

export const title = style({ display: 'flex', flexWrap: 'wrap', gap: `0 ${theme.space[2]}` });

export const name = style({ color: theme.color.text.primary, fontWeight: theme.weight.semibold });

export const trigger = style({ color: theme.color.text.secondary });

/** Its notes wrap under it rather than squeeze the name. */
export const control = style({
  display: 'flex',
  justifyContent: 'flex-end',
  maxWidth: '12rem',
  textAlign: 'right',
});

export const lines = style({
  gridColumn: '1 / -1',
  margin: 0,
  padding: 0,
  listStyle: 'none',
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
});

/** A switch and its note keep to the right, as a stepper does. */
globalStyle(`${control} > *`, { alignItems: 'flex-end' });
