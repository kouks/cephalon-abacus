import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

export const area = style({ position: 'absolute', inset: 0, cursor: 'col-resize' });

/** The slider lies over the graph and leaves the pointer to it, and to the drag. */
export const overlay = style({ position: 'absolute', inset: 0, pointerEvents: 'none' });

/** React Aria makes the track relative, so it takes the plot's height. */
export const track = style({ height: '100%' });

/** An edge of the range: shown once there is one, or while the keyboard is on it. */
export const edge = style([focusRing, { top: 0, bottom: 0, width: '2px' }]);

export const shownEdge = style([edge, { background: theme.color.accent.base }]);
