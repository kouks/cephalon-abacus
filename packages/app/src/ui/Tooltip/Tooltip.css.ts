import { keyframes, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { REDUCED_MOTION } from '../Control.css';

const enter = keyframes({ from: { opacity: 0, transform: 'scale(0.97)' } });

export const tooltip = style({
  maxWidth: '280px',
  padding: `${theme.space[1]} ${theme.space[2]}`,
  borderRadius: theme.radius.sm,
  border: `1px solid ${theme.color.line.strong}`,
  background: theme.color.surface.raised,
  color: theme.color.text.primary,
  fontSize: theme.size.md,
  lineHeight: theme.leading.snug,
  selectors: {
    '&[data-entering]': { animation: `${enter} ${theme.motion.fast} ${theme.motion.ease}` },
  },
  '@media': { [REDUCED_MOTION]: { animation: 'none' } },
});

export const wide = style([tooltip, { maxWidth: '420px' }]);
