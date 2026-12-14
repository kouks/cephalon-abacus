import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { paint } from './CompareSheet/CompareSheet.css';

/** What the fight's graphs place on them: drawn for the eye alone, their words in `aria-label`. */
export const placed = style({ position: 'absolute', pointerEvents: 'none' });

/** A line down a graph at a tick of the time axis. */
export const timeLine = style([
  placed,
  { top: 0, bottom: 0, width: '1px', background: theme.color.line.subtle },
]);

/** A tick's words: the health's up the right, the time axis's along the bottom. */
export const tick = style([
  placed,
  { color: theme.color.text.secondary, fontSize: theme.size.xs, whiteSpace: 'nowrap' },
]);

/** A build's letter beside its mark. */
export const letter = style([
  placed,
  {
    color: theme.color.text.primary,
    fontSize: theme.size.sm,
    fontWeight: theme.weight.semibold,
    lineHeight: '16px',
    whiteSpace: 'nowrap',
  },
]);

/** A round mark in the build's colour, ringed in the panel's, centred on its place. */
export const marker = style([
  placed,
  {
    borderRadius: '50%',
    background: paint,
    boxShadow: `0 0 0 2px ${theme.color.surface.panel}`,
    transform: 'translate(-50%, -50%)',
  },
]);
