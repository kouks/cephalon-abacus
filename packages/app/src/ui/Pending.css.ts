import { keyframes, style } from '@vanilla-extract/css';

import { PENDING_FADE } from '@/theme/tokens';

import { REDUCED_MOTION } from './Control.css';

const fade = keyframes({ '50%': { opacity: PENDING_FADE } });

/**
 * A number being worked out, as a build's gains are fought (ABA-462): it fades out and in, and stays
 * faded where motion is reduced. Never so far it stops being readable (`PENDING_FADE`).
 */
export const pending = style({
  animation: `${fade} 1.6s ease-in-out infinite`,
  '@media': { [REDUCED_MOTION]: { animation: 'none', opacity: PENDING_FADE } },
});
