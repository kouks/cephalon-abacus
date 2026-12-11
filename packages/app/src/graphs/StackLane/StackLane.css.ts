import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const title = style({ display: 'flex', flexDirection: 'column', gap: '2px' });

export const name = style({ color: theme.color.text.primary, fontSize: theme.size.md });

export const lane = style({ position: 'absolute', inset: 0, overflow: 'hidden' });

export const svg = style({ position: 'absolute', inset: 0, width: '100%', height: '100%' });

/** A step's count, over its middle. */
export const count = style({
  position: 'absolute',
  transform: 'translate(-50%, -110%)',
  color: theme.color.text.primary,
  fontSize: theme.size.sm,
  lineHeight: 1,
  whiteSpace: 'nowrap',
});

/** A proc: a mark at the lane's top, and how many where more than one. */
export const proc = style({
  position: 'absolute',
  top: 0,
  transform: 'translateX(-0.35em)',
  fontSize: theme.size.sm,
  lineHeight: 1,
  whiteSpace: 'nowrap',
});
