import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** A long fight's table, folded under its graph, scrolls inside its own box; an open one doesn't. */
export const scroll = style({ maxHeight: '320px', overflow: 'auto' });

export const table = style({
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: theme.size.md,
  fontVariantNumeric: 'tabular-nums',
});

export const caption = style({
  textAlign: 'left',
  color: theme.color.text.muted,
  paddingBottom: theme.space[1],
});

export const head = style({
  position: 'sticky',
  top: 0,
  padding: `${theme.space[1]} ${theme.space[2]}`,
  background: theme.color.surface.panel,
  color: theme.color.text.muted,
  fontWeight: theme.weight.medium,
  textAlign: 'right',
  selectors: { '&:first-child': { textAlign: 'left' } },
});

export const cell = style({
  padding: `${theme.space[1]} ${theme.space[2]}`,
  borderTop: `1px solid ${theme.color.line.subtle}`,
  color: theme.color.text.secondary,
  textAlign: 'right',
  selectors: { '&:first-child': { textAlign: 'left' } },
});
