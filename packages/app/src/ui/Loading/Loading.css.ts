import { keyframes, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { REDUCED_MOTION } from '../Control.css';

export const loading = style({ display: 'flex', flexDirection: 'column', gap: theme.space[3] });

const pulse = keyframes({ '50%': { opacity: 0.45 } });

/** Grey bars where the numbers will be, breathing slowly, still where motion is reduced. */
export const bar = style({
  height: '14px',
  borderRadius: theme.radius.sm,
  background: theme.color.surface.selected,
  animation: `${pulse} 1.6s ease-in-out infinite`,
  ':first-child': { height: '44px', width: '40%' },
  '@media': { [REDUCED_MOTION]: { animation: 'none' } },
});
