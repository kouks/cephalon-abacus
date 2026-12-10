import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const fields = style({ display: 'flex', flexDirection: 'column', gap: theme.space[3] });

/** A status's Stepper, and the button that takes it off level with its box. */
export const status = style({ display: 'flex', alignItems: 'end', gap: theme.space[2] });
