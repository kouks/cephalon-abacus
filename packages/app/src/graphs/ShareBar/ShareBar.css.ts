import { createVar, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** A share's colour, which each sets on itself. */
export const shareColor = createVar();

export const shareBar = style({ display: 'flex', flexDirection: 'column', gap: theme.space[2] });

export const bar = style({
  display: 'flex',
  height: theme.space[4],
  border: `1px solid ${theme.color.line.strong}`,
});

export const segment = style({ flexBasis: 0, background: shareColor });

/** DoT: stripes of its status's colour, as in the bars over time. */
export const hatched = style([
  segment,
  { background: `repeating-linear-gradient(135deg, ${shareColor} 0 2px, transparent 2px 5px)` },
]);

export const legend = style({ margin: 0, padding: 0, listStyle: 'none' });

export const item = style({
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[2],
  padding: `${theme.space[1]} 0`,
  borderTop: `1px solid ${theme.color.line.subtle}`,
});

export const swatch = style([segment, { width: '0.75rem', height: '0.75rem', flex: 'none' }]);

export const hatchedSwatch = style([
  hatched,
  { width: '0.75rem', height: '0.75rem', flex: 'none' },
]);

export const name = style({ flex: 1, color: theme.color.text.secondary });

export const share = style({ color: theme.color.text.primary, fontVariantNumeric: 'tabular-nums' });
