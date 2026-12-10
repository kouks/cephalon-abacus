import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const fields = style({ display: 'flex', flexDirection: 'column', gap: theme.space[3] });
