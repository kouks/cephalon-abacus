import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const histogram = style({ display: 'flex', flexDirection: 'column', gap: theme.space[2] });

export const plot = style({
  position: 'relative',
  height: '6rem',
  borderBottom: `1px solid ${theme.color.line.strong}`,
});

/** The median: a solid line through the bars. */
export const median = style({
  position: 'absolute',
  top: 0,
  bottom: 0,
  borderLeft: `2px solid ${theme.color.text.primary}`,
  pointerEvents: 'none',
});

/** p10 and p90: dashed, so they stand apart from the median by more than weight. */
export const edge = style([median, { borderLeftStyle: 'dashed', borderLeftWidth: '1px' }]);

export const quantiles = style({
  display: 'flex',
  justifyContent: 'space-between',
  margin: 0,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
});

export const quantile = style({ display: 'flex', gap: theme.space[1] });

export const value = style({
  margin: 0,
  color: theme.color.text.primary,
  fontVariantNumeric: 'tabular-nums',
});
