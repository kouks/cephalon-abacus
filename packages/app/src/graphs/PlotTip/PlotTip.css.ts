import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** What is under the pointer, in words, beside it. */
export const tip = style({
  position: 'absolute',
  top: theme.space[2],
  zIndex: 2,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  minWidth: '13rem',
  padding: `${theme.space[2]} ${theme.space[3]}`,
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.md,
  background: theme.color.surface.raised,
  boxShadow: `0 4px 16px ${theme.color.overlay.shadow}`,
  color: theme.color.text.primary,
  fontSize: theme.size.sm,
  pointerEvents: 'none',
});

export const title = style({ color: theme.color.text.muted });

export const rows = style({ display: 'flex', flexDirection: 'column', gap: '2px', margin: 0 });

export const row = style({
  display: 'flex',
  justifyContent: 'space-between',
  gap: theme.space[4],
  fontVariantNumeric: 'tabular-nums',
});

/** What the shot inflicted, under its parts, a rule between. */
export const note = style({
  selectors: {
    [`${row}:not(&) + &`]: {
      marginBlockStart: theme.space[1],
      paddingBlockStart: theme.space[1],
      borderTop: `1px solid ${theme.color.line.subtle}`,
    },
  },
});

export const swatch = style({
  display: 'inline-block',
  width: theme.space[2],
  height: theme.space[2],
  marginInlineEnd: theme.space[1],
  borderRadius: theme.radius.sm,
});

export const detail = style({ color: theme.color.text.muted });
