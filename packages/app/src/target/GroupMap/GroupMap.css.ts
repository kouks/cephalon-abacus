import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { roles } from '../RoleMark/RoleMark.css';

export { roles };

export const map = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[2],
  margin: 0,
});

export const picture = style({
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.md,
  background: theme.color.surface.ground,
});

export const axis = style({ fill: 'none', stroke: theme.color.line.control });

export const tick = style({ fill: theme.color.text.muted, fontSize: theme.size.xs });

export const player = style({ fill: theme.color.accent.base });

/** The first target's. */
export const ring = style({ fill: 'none', stroke: theme.color.accent.base, strokeWidth: 1.5 });

export const radius = style([ring, { strokeWidth: 1, strokeDasharray: '3 3' }]);

export const legend = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: `${theme.space[1]} ${theme.space[3]}`,
  margin: 0,
  padding: 0,
  listStyle: 'none',
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
});

export const entry = style({ display: 'flex', alignItems: 'center', gap: '6px' });

export const key = style({ display: 'block', flex: 'none', width: '14px', height: '14px' });
