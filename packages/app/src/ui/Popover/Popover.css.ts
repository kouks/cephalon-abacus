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

/** A list of rows to its edges, as the archive is (ABA-501): wider, scrolled within, 4px in. */
export const list = style([
  popover,
  {
    boxSizing: 'border-box',
    width: `min(400px, calc(100vw - 2 * ${theme.space[4]}))`,
    maxWidth: 'none',
    overflowY: 'auto',
  },
]);

export const listDialog = style({ padding: theme.space[1], outline: 'none' });
