import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { paint } from '../CompareSheet/CompareSheet.css';
import { placed, tick } from '../Plot.css';

export const strip = style({ position: 'relative' });

/** A build's lane: its letter, its rod and its bead, or None killed. */
export const lane = style([placed, { left: 0, right: 0, height: '28px' }]);

export const laneLetter = style({ top: '6px', transform: 'translateX(calc(-100% - 10px))' });

export const rod = style([
  placed,
  { top: '11px', height: '6px', borderRadius: theme.radius.sm, background: paint },
]);

export const bead = style({ top: '14px', width: '12px', height: '12px' });

export const none = style([tick, { left: 0, top: '6px' }]);
