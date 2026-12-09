import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { focusRing, TOUCH } from '../Control.css';

export const group = style({ display: 'flex', flexDirection: 'column', gap: theme.space[1] });

export const list = style({ display: 'flex', flexWrap: 'wrap', gap: theme.space[2] });

export const chip = style([
  focusRing,
  {
    display: 'inline-flex',
    alignItems: 'center',
    gap: theme.space[2],
    height: theme.control.sm,
    paddingLeft: theme.space[3],
    border: `1px solid ${theme.color.line.strong}`,
    borderRadius: theme.radius.md,
    background: theme.color.surface.raised,
    color: theme.color.text.primary,
    fontSize: theme.size.md,
    cursor: 'default',
    selectors: { '&[data-hovered]': { borderColor: theme.color.line.control } },
    '@media': { [TOUCH]: { height: theme.control.lg } },
  },
]);

/** A swatch: a status's or a series' colour, beside its name. */
export const swatch = style({ width: '8px', height: '8px', borderRadius: '2px' });

export const remove = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  alignSelf: 'stretch',
  width: theme.control.sm,
  padding: 0,
  border: 0,
  borderRadius: `0 ${theme.radius.md} ${theme.radius.md} 0`,
  background: 'transparent',
  color: theme.color.text.muted,
  cursor: 'pointer',
  selectors: {
    '&[data-hovered]': { background: theme.color.surface.hover, color: theme.color.text.primary },
  },
  '@media': { [TOUCH]: { width: theme.control.lg } },
});
