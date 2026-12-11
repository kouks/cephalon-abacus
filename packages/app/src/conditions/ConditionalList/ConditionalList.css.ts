import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** Turn all on and Turn all off, over the rows. */
export const all = style({ display: 'flex', flexWrap: 'wrap', gap: theme.space[2] });

export const rows = style({ display: 'flex', flexDirection: 'column' });
