import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** In the colour of the text around it. */
export const picture = style({
  display: 'block',
  boxSizing: 'border-box',
  flex: 'none',
  width: '56px',
  height: '40px',
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.sm,
  background: theme.color.surface.ground,
  fill: 'currentColor',
});
