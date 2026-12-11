import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const group = style({ display: 'flex', flexDirection: 'column' });

export const head = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.space[3],
  padding: `14px ${theme.space[5]}`,
  borderBottom: `1px solid ${theme.color.line.default}`,
});

export const badge = style({
  padding: `2px ${theme.space[2]}`,
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.sm,
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
  whiteSpace: 'nowrap',
});
