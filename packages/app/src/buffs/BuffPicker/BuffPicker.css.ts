import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const picker = style({ display: 'flex', flexDirection: 'column', gap: theme.space[2] });

/** The list scrolls inside its border, as a popover's does. */
export const list = style({
  maxHeight: '320px',
  overflow: 'auto',
  padding: theme.space[1],
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.lg,
  background: theme.color.surface.raised,
});
