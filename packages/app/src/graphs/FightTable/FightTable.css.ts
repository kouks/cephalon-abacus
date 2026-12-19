import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing, TOUCH } from '@/ui/Control.css';

/** A long table scrolls inside its panel, its headers staying on top. */
export const scroll = style({ maxHeight: '24rem', overflow: 'auto' });

/** One that shows every row scrolls sideways alone. */
export const wide = style({ overflowX: 'auto' });

/** A bar of a cell's parts. */
export const bar = style({
  display: 'flex',
  gap: '2px',
  minWidth: '8rem',
  height: '0.625rem',
  borderRadius: theme.radius.sm,
  overflow: 'hidden',
});

export const table = style({ width: '100%', borderCollapse: 'collapse', fontSize: theme.size.sm });

export const cell = style([
  focusRing,
  {
    padding: `${theme.space[2]} ${theme.space[3]}`,
    textAlign: 'left',
    whiteSpace: 'nowrap',
    borderBottom: `1px solid ${theme.color.line.subtle}`,
  },
]);

export const number = style([cell, { textAlign: 'right', fontVariantNumeric: 'tabular-nums' }]);

export const column = style({
  position: 'sticky',
  top: 0,
  background: theme.color.surface.panel,
  color: theme.color.text.muted,
  fontWeight: theme.weight.medium,
  borderBottom: `1px solid ${theme.color.line.strong}`,
  cursor: 'pointer',
  selectors: { '&[data-hovered]': { color: theme.color.text.primary } },
});

export const heading = style({ display: 'inline-flex', gap: theme.space[1], alignItems: 'center' });

/** Where it sorts, and which way: aria-sort says it to a screen reader. */
export const arrow = style({ minWidth: '0.75em', fontSize: '0.75em' });

/** The picked row: its own surface, and a bar down its left edge, so it shows by shape too. */
export const row = style([
  focusRing,
  {
    color: theme.color.text.secondary,
    cursor: 'pointer',
    selectors: {
      '&[data-hovered]': { background: theme.color.surface.hover },
      '&[data-selected]': {
        background: theme.color.surface.selected,
        color: theme.color.text.primary,
        boxShadow: `inset 3px 0 0 ${theme.color.accent.base}`,
      },
    },
    '@media': { [TOUCH]: { height: '44px' } },
  },
]);
