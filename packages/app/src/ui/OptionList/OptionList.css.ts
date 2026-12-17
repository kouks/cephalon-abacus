import { globalStyle, style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { TOUCH } from '../Control.css';

/** The popover a list opens in, as wide as what opened it. */
export const popover = style({
  boxSizing: 'border-box',
  minWidth: 'var(--trigger-width)',
  maxHeight: '320px',
  overflow: 'auto',
  padding: theme.space[1],
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.lg,
  background: theme.color.surface.raised,
  boxShadow: `0 8px 24px ${theme.color.overlay.shadow}`,
});

export const list = style({ outline: 'none' });

/** A menu's line under its items: why some can't be pressed. */
export const foot = style({
  margin: 0,
  padding: `${theme.space[2]} ${theme.space[3]} ${theme.space[1]}`,
  borderTop: `1px solid ${theme.color.line.default}`,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
});

export const header = style({
  padding: `${theme.space[2]} ${theme.space[3]} ${theme.space[1]}`,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
});

export const item = style({
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[2],
  minHeight: theme.control.sm,
  padding: `0 ${theme.space[3]} 0 ${theme.space[2]}`,
  borderRadius: theme.radius.sm,
  color: theme.color.text.secondary,
  cursor: 'pointer',
  outline: 'none',
  selectors: {
    '&[data-focused]': { background: theme.color.surface.hover, color: theme.color.text.primary },
    '&[data-selected]': { color: theme.color.text.primary },
    '&[data-focus-visible]': { boxShadow: `inset 0 0 0 1px ${theme.color.accent.base}` },
    '&[data-disabled]': { color: theme.color.text.muted, cursor: 'default' },
  },
  '@media': { [TOUCH]: { minHeight: theme.control.lg } },
});

const bar = `inset 3px 0 0 ${theme.color.accent.base}`;

const barFocused = `${bar}, inset 0 0 0 1px ${theme.color.accent.base}`;

/**
 * A row of a popover's list, a setting in a menu, ticked and barred while on, or a step of a walk:
 * flush with its column, the chosen one on a darker row with a thick accent bar along its edge, so
 * it shows by shape as well as colour.
 */
export const items = styleVariants({
  tick: [item],
  check: [
    item,
    {
      selectors: {
        '&[data-selected]': { boxShadow: bar, borderStartStartRadius: 0, borderEndStartRadius: 0 },
        '&[data-selected][data-focus-visible]': { boxShadow: barFocused },
      },
    },
  ],
  step: [
    item,
    {
      minHeight: '36px',
      padding: `0 ${theme.space[3]} 0 ${theme.space[5]}`,
      borderRadius: 0,
      selectors: {
        '&[data-selected]': {
          background: theme.color.surface.selected,
          boxShadow: bar,
          fontWeight: theme.weight.medium,
        },
        '&[data-selected][data-focus-visible]': { boxShadow: barFocused },
      },
    },
  ],
});

/** The chosen item's tick or chevron, kept in place for the others so labels line up. */
export const mark = style({ display: 'flex', width: '16px', color: theme.color.accent.text });

// A step's chevron points on from the end of its row, after its badge.
globalStyle(`${items.step} > ${mark}`, { order: 1 });

export const icon = style({ display: 'flex' });

export const label = style({ flex: 1 });

/** A row that matters less, out of the way until hovered or focused: a shard with no weapon bonus. */
export const muted = style({ color: theme.color.text.muted });

/** Its value, at the end of its row. */
export const detail = style({ flex: 'none', fontVariantNumeric: 'tabular-nums' });

export const badge = style({
  padding: `0 ${theme.space[1]}`,
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.sm,
  color: theme.color.text.muted,
  fontSize: theme.size.xs,
  lineHeight: '18px',
});
