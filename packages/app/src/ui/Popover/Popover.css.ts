import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const popover = style({
  maxWidth: '360px',
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.lg,
  background: theme.color.surface.raised,
  boxShadow: `0 8px 24px ${theme.color.overlay.shadow}`,
});

export const dialog = style({ padding: theme.space[3], outline: 'none' });
