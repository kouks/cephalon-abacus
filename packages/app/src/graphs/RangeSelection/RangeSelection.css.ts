import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing, TOUCH } from '@/ui/Control.css';

/** A drag starts anywhere on the plot, and selects no text on its way. */
export const area = style({
  position: 'absolute',
  inset: 0,
  cursor: 'col-resize',
  userSelect: 'none',
});

/** The slider lies over the graph and leaves the pointer to the drag, but for its handles. */
export const overlay = style({ position: 'absolute', inset: 0, pointerEvents: 'none' });

/** React Aria makes the track relative, so it takes the plot's height. */
export const track = style({ height: '100%' });

const over = style({ position: 'absolute', pointerEvents: 'none' });

/** The run outside the window, shaded toward the ground. */
export const shade = style([
  over,
  {
    top: 0,
    bottom: 0,
    background: `color-mix(in srgb, ${theme.color.surface.ground} 60%, transparent)`,
  },
]);

/** The window, framed a little past the plot's top and foot. */
export const frame = style([
  over,
  {
    top: '-4px',
    bottom: '-4px',
    boxSizing: 'border-box',
    border: `1px solid ${theme.color.accent.base}`,
    borderRadius: theme.radius.sm,
    background: `color-mix(in srgb, ${theme.color.accent.base} 6%, transparent)`,
  },
]);

/** An edge: a pill on the frame's side, in a hit area wider than it, which a pointer drags alone. */
export const handle = style([
  focusRing,
  {
    top: 0,
    bottom: 0,
    width: '16px',
    pointerEvents: 'auto',
    cursor: 'ew-resize',
    '::before': {
      content: '""',
      position: 'absolute',
      top: '50%',
      left: '50%',
      width: '6px',
      height: '22px',
      transform: 'translate(-50%, -50%)',
      borderRadius: '2px',
      background: theme.color.accent.base,
    },
    '@media': { [TOUCH]: { width: theme.control.lg } },
  },
]);
