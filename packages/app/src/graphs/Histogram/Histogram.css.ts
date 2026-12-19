import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

const NARROW = 'screen and (max-width: 40rem)';

export const histogram = style({ display: 'flex', flexDirection: 'column', minWidth: 0 });

/** The run picked, named over its bar. */
export const over = style({ position: 'relative', height: '20px' });

const centred = style({
  position: 'absolute',
  top: 0,
  transform: 'translateX(-50%)',
  whiteSpace: 'nowrap',
  fontVariantNumeric: 'tabular-nums',
});

export const picked = style([
  centred,
  { color: theme.color.accent.text, fontSize: theme.size.sm, lineHeight: '16px' },
]);

/** The runs apart, named over their bar at the plot's end. */
export const rest = style({
  position: 'absolute',
  top: 0,
  insetInlineEnd: 0,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  lineHeight: '16px',
});

export const restPicked = style([rest, { color: theme.color.accent.text }]);

export const plot = style({
  position: 'relative',
  height: '6rem',
  borderBottom: `1px solid ${theme.color.line.strong}`,
});

/** A tenth's edge or the median: a dashed line through the bars, its number under it. */
export const mark = style({
  position: 'absolute',
  top: 0,
  bottom: 0,
  borderLeft: `1px dashed ${theme.color.text.secondary}`,
  pointerEvents: 'none',
});

const ROW = { display: 'flex', justifyContent: 'space-between', gap: theme.space[2] } as const;
const IN_ROW = { position: 'static', transform: 'none', whiteSpace: 'normal' } as const;

/**
 * Each under its mark, or a row of three where the marks are too close or the plot too narrow: short
 * of the runs apart, 3 of the plot's 27 bars, which no mark counts.
 */
export const quantiles = style({
  position: 'relative',
  minHeight: '3rem',
  boxSizing: 'border-box',
  margin: `${theme.space[2]} 0 0`,
  selectors: { '&[data-crowded]': ROW, '&[data-rest]': { paddingInlineEnd: '11%' } },
  '@media': { [NARROW]: ROW },
});

export const quantile = style([
  centred,
  {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    selectors: { [`${quantiles}[data-crowded] > &`]: IN_ROW },
    '@media': { [NARROW]: IN_ROW },
  },
]);

export const name = style({
  color: theme.color.text.muted,
  fontFamily: theme.font.display,
  fontSize: theme.size.xs,
  fontWeight: theme.weight.semibold,
  letterSpacing: theme.tracking.caps,
  lineHeight: '14px',
  textTransform: 'uppercase',
});

export const value = style({ margin: 0, fontSize: theme.size.md, lineHeight: '18px' });

export const detail = style([value, { color: theme.color.text.muted, fontSize: theme.size.sm }]);
