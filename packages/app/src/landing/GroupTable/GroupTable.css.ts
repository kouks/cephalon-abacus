import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const group = style({ display: 'flex', flexDirection: 'column' });

export const head = style({
  padding: `14px ${theme.space[5]}`,
  borderBottom: `1px solid ${theme.color.line.default}`,
});
