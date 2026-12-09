import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const cell = style({ position: 'absolute', bottom: 0, background: theme.color.accent.base });
