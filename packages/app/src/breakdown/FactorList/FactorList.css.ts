import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const list = style({ display: 'flex', flexDirection: 'column', gap: theme.space[2] });
