import { keyframes, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { MOTION } from '../Control.css';

export const progress = style({
  display: 'grid',
  gridTemplateColumns: '1fr auto',
  rowGap: theme.space[1],
  columnGap: theme.space[3],
  minWidth: '200px',
  maxWidth: '26.25rem',
});

export const value = style({ color: theme.color.text.secondary, fontSize: theme.size.md });

export const track = style({
  gridColumn: '1 / -1',
  position: 'relative',
  height: '6px',
  overflow: 'hidden',
  borderRadius: '3px',
  background: theme.color.line.strong,
});

const slide = keyframes({
  from: { transform: 'translateX(-100%)' },
  to: { transform: 'translateX(250%)' },
});

export const fill = style({
  height: '100%',
  borderRadius: '3px',
  background: theme.color.accent.base,
  selectors: { [`${progress}:not([aria-valuenow]) &`]: { width: '40%' } },
  '@media': {
    [MOTION]: {
      transition: `width ${theme.motion.fast} ease`,
      selectors: {
        [`${progress}:not([aria-valuenow]) &`]: {
          animation: `${slide} 1.2s ${theme.motion.ease} infinite`,
        },
      },
    },
  },
});
