import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const lane = style({ position: 'absolute', inset: 0, overflow: 'hidden' });

const stretch = style({ position: 'absolute', top: 0, bottom: 0 });

/** The Incarnon form: a strip along the lane's foot, under the magazines. */
export const form = style({
  position: 'absolute',
  bottom: 0,
  height: '3px',
  background: theme.color.accent.base,
});

export const reload = style([
  stretch,
  {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    color: theme.color.text.muted,
    fontSize: theme.size.sm,
    whiteSpace: 'nowrap',
  },
]);

export const magazine = style([
  stretch,
  {
    top: '2px',
    bottom: '5px',
    border: `1px solid ${theme.color.accent.base}`,
    borderRadius: theme.radius.sm,
    background: theme.color.surface.raised,
    overflow: 'hidden',
  },
]);

export const name = style({
  position: 'absolute',
  top: 0,
  left: theme.space[1],
  color: theme.color.text.primary,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.semibold,
  lineHeight: 1.2,
  whiteSpace: 'nowrap',
});

/** A shot: a tick at the box's foot. */
export const tick = style({
  position: 'absolute',
  bottom: 0,
  width: '1px',
  height: '40%',
  background: theme.color.accent.text,
});
