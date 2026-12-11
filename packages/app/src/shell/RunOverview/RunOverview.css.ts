import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const title = style({ display: 'flex', flexDirection: 'column', gap: theme.space[1] });
