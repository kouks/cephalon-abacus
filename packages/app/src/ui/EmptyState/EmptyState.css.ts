import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const empty = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: theme.space[2],
  padding: `${theme.space[8]} ${theme.space[4]}`,
  border: `1px dashed ${theme.color.line.strong}`,
  borderRadius: theme.radius.lg,
  textAlign: 'center',
});

export const title = style({
  margin: 0,
  fontSize: theme.size.base,
  fontWeight: theme.weight.semibold,
});

export const text = style({ margin: 0, maxWidth: '44ch', color: theme.color.text.muted });

export const action = style({ marginTop: theme.space[2] });
