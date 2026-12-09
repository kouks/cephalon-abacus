import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const shortcut = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.space[1],
  fontFamily: 'inherit',
});

export const key = style({
  minWidth: '20px',
  padding: `0 ${theme.space[1]}`,
  boxSizing: 'border-box',
  border: `1px solid ${theme.color.line.strong}`,
  borderBottomWidth: '2px',
  borderRadius: theme.radius.sm,
  background: theme.color.surface.raised,
  color: theme.color.text.secondary,
  fontFamily: theme.font.body,
  fontSize: theme.size.sm,
  lineHeight: '20px',
  textAlign: 'center',
});

export const plus = style({ color: theme.color.text.muted, fontSize: theme.size.sm });
