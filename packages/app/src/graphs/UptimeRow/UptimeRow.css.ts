import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const lane = style({ position: 'absolute', inset: 0, overflow: 'hidden' });

/** A stretch it was up, its stacks at its start. */
export const cell = style({
  position: 'absolute',
  top: '20%',
  bottom: '20%',
  display: 'flex',
  alignItems: 'center',
  paddingLeft: theme.space[1],
  overflow: 'hidden',
  background: theme.color.accent.base,
  color: theme.color.accent.on,
  fontSize: theme.size.sm,
  fontWeight: 600,
  lineHeight: 1,
  whiteSpace: 'nowrap',
});

/** A refresh while up: a gap across the band. */
export const notch = style({
  position: 'absolute',
  top: '20%',
  bottom: '20%',
  width: '2px',
  transform: 'translateX(-1px)',
  background: theme.color.surface.panel,
});
