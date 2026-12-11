import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** Greyed and a hair apart, so it reads as a unit, not a digit. */
export const magnitude = style({ marginInlineStart: '0.1em', color: theme.color.text.muted });
