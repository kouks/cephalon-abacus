import { style } from '@vanilla-extract/css';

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
  },
  '@media': { [TOUCH]: { minHeight: theme.control.lg } },
});

/** The selected item's tick, kept in place for the others so labels line up. */
export const tick = style({ display: 'flex', width: '16px', color: theme.color.accent.text });

export const icon = style({ display: 'flex' });

export const label = style({ flex: 1 });

export const badge = style({
  padding: `0 ${theme.space[1]}`,
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.sm,
  color: theme.color.text.muted,
  fontSize: theme.size.xs,
  lineHeight: '18px',
});
