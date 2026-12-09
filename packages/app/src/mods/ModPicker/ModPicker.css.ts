import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing, TOUCH } from '@/ui/Control.css';

export const picker = style({ display: 'flex', flexDirection: 'column', gap: theme.space[4] });

export const head = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: theme.space[4],
});

export const list = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, 152px)',
  gap: theme.space[4],
  margin: 0,
  padding: theme.space[1],
});

export const item = style([
  focusRing,
  {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.space[1],
    borderRadius: theme.radius.card,
    cursor: 'pointer',
    selectors: { '&[data-dragging]': { opacity: 0.5 } },
  },
]);

export const foot = style({ display: 'flex', alignItems: 'center', gap: theme.space[2] });

export const drag = style([
  focusRing,
  {
    flex: 'none',
    display: 'grid',
    placeItems: 'center',
    width: theme.control.sm,
    height: theme.control.sm,
    padding: 0,
    border: 0,
    borderRadius: theme.radius.sm,
    background: 'none',
    color: theme.color.text.secondary,
    cursor: 'grab',
    selectors: { '&[data-hovered]': { background: theme.color.surface.hover } },
    '@media': { [TOUCH]: { width: theme.control.lg, height: theme.control.lg } },
  },
]);

export const clash = style({ color: theme.color.text.muted, fontSize: theme.size.sm });
