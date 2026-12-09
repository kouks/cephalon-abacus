import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const chip = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.space[3],
  padding: `${theme.space[2]} ${theme.space[2]} ${theme.space[2]} ${theme.space[3]}`,
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.md,
  background: theme.color.surface.raised,
});

export const text = style({
  display: 'flex',
  flexDirection: 'column',
  flex: '1 1 8rem',
  margin: 0,
});

export const name = style({ color: theme.color.text.primary, fontSize: theme.size.md });

export const gives = style({ color: theme.color.text.secondary, fontSize: theme.size.sm });

export const strength = style({ width: '9rem' });
