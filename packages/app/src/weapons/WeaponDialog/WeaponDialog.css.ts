import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The name over the weapon, apart as fields are. */
export const fields = style({ display: 'flex', flexDirection: 'column', gap: theme.space[4] });
