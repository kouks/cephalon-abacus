import { style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The label, plot and value columns: fixed sides, so every graph's plot is as wide as the next. */
export const frame = style({
  display: 'grid',
  gridTemplateColumns: '10rem minmax(0, 1fr) 4.5rem',
  alignItems: 'stretch',
  fontVariantNumeric: 'tabular-nums',
  '@media': {
    'screen and (max-width: 40rem)': { gridTemplateColumns: '5.5rem minmax(0, 1fr) 3rem' },
  },
});

const column = style({
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  minWidth: 0,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
});

export const label = style([column, { paddingRight: theme.space[2], overflowWrap: 'anywhere' }]);

export const side = style([column, { paddingLeft: theme.space[2], textAlign: 'right' }]);

const plotBase = style({ position: 'relative', minWidth: 0 });

const HEIGHTS = {
  tall: '160px',
  short: '72px',
  row: '18px',
  strip: '22px',
  /** A timeline's lane: the weapon's magazines, a layer's line. */
  lane: '28px',
  /** A status's stacks as steps, with its procs over them. */
  steps: '56px',
  axis: '1.4em',
} as const;

export type Size = keyof typeof HEIGHTS;

export const plot = styleVariants(HEIGHTS, (height, size) => [
  plotBase,
  { height },
  size === 'axis' ? {} : { borderBottom: `1px solid ${theme.color.line.strong}` },
  size === 'row' ? { background: theme.color.surface.raised } : {},
]);

/** An event at a moment: a dashed line from top to bottom. */
export const line = style({
  position: 'absolute',
  top: 0,
  bottom: 0,
  borderLeft: `1px dashed ${theme.color.text.muted}`,
  pointerEvents: 'none',
});

/** An event over a stretch, such as a reload: a band behind the series. */
export const band = style({
  position: 'absolute',
  top: 0,
  bottom: 0,
  background: theme.color.surface.selected,
  pointerEvents: 'none',
});

/** The range picked: the accent's wash, edged, apart from an event's band. */
export const range = style([
  band,
  {
    background: theme.color.accent.wash,
    borderLeft: `1px solid ${theme.color.accent.base}`,
    borderRight: `1px solid ${theme.color.accent.base}`,
  },
]);
