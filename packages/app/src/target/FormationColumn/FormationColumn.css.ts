import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** It scrolls on its own where it is taller than the dialog. */
export const column = style({ flex: 1, minHeight: 0, overflow: 'auto' });

export const mission = style({ padding: `${theme.space[3]} ${theme.space[5]}` });

export const count = style({ padding: `${theme.space[3]} ${theme.space[5]}` });
