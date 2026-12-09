import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The target and the run side by side, wrapping on a phone, the results across under them. */
export const section = style({
  display: 'flex',
  flexWrap: 'wrap',
  border: `1px solid ${theme.color.line.default}`,
  borderRadius: theme.radius.lg,
  background: theme.color.surface.panel,
});

export const part = style({
  flex: '1 1 26rem',
  minWidth: 0,
  padding: `${theme.space[3]} ${theme.space[4]}`,
  borderBottom: `1px solid ${theme.color.line.default}`,
});

export const results = style({ flex: '1 1 100%', minWidth: 0, padding: theme.space[4] });

export const problems = style({ margin: 0, paddingInlineStart: theme.space[5] });
