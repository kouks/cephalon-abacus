import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const body = style({ display: 'flex', flexDirection: 'column', gap: theme.space[4] });

export const series = style({ display: 'flex', flexDirection: 'column', gap: theme.space[2] });

export const note = style({ margin: 0, color: theme.color.text.muted, fontSize: theme.size.sm });
