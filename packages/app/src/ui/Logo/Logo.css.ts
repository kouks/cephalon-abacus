import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const logo = style({ flex: 'none', display: 'block' });

export const slice = style({ fill: theme.color.text.primary });

export const slipped = style({ fill: theme.color.accent.base });
