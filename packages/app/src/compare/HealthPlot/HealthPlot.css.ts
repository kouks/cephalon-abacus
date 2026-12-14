import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { placed, tick } from '../Plot.css';

export const plot = style({ position: 'relative', height: '200px' });

/** A line across at a tick of the health. */
export const rule = style([
  placed,
  { left: 0, right: 0, height: '1px', background: theme.color.line.subtle },
]);

export const healthTick = style([
  tick,
  { left: '100%', marginLeft: theme.space[2], transform: 'translateY(-50%)' },
]);

export const dot = style({ width: '8px', height: '8px' });

/** A letter above and beside its dot: to its right, or its left near the health's ticks. */
export const letterRight = style({ transform: `translate(${theme.space[2]}, -22px)` });

export const letterLeft = style({
  transform: `translate(calc(-100% - ${theme.space[2]}), -22px)`,
});

/** Fights of an older scenario, kept until the new ones come, tagged as the runs' section is. */
export const stale = style({
  '::after': {
    content: '"Updating"',
    position: 'absolute',
    top: 0,
    insetInlineEnd: 0,
    padding: `0 ${theme.space[2]}`,
    border: `1px solid ${theme.color.line.strong}`,
    borderRadius: theme.radius.sm,
    background: theme.color.surface.raised,
    color: theme.color.text.secondary,
    fontSize: theme.size.sm,
  },
});
