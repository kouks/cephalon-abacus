import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const title = style({
  margin: 0,
  fontFamily: theme.font.display,
  fontWeight: theme.weight.semibold,
  fontSize: theme.size.xxl,
  lineHeight: 1.15,
});

export const words = style({
  maxWidth: '500px',
  margin: `14px 0 0`,
  fontSize: theme.size.lg,
  lineHeight: 1.5,
});
