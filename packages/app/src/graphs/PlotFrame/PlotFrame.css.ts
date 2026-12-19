import { style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The label column's width, which every row of the run's views lines up with: wide enough for "Damage by type" and "Electricity 172.6 M" on a line each (ABA-294). */
export const LABEL = '14rem';

/**
 * The label, plot and value columns: fixed sides, so every graph's plot is as wide as the next. The
 * views keep a width that fits them, scrolling sideways on a phone rather than squeezing them.
 */
export const frame = style({
  display: 'grid',
  gridTemplateColumns: `${LABEL} minmax(0, 1fr) 3.25rem`,
  alignItems: 'stretch',
  fontVariantNumeric: 'tabular-nums',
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
  /** The events over a group's kills, a line each. */
  strips: '36px',
  /** A timeline's lane: the weapon's magazines, a layer's line. */
  lane: '28px',
  /** One of a group's enemies, many to a stack and so no rule under each. */
  enemy: '20px',
  /** A status's stacks as steps, with its procs over them. */
  steps: '56px',
  axis: '1.4em',
} as const;

export type Size = keyof typeof HEIGHTS;

export const plot = styleVariants(HEIGHTS, (height, size) => [
  plotBase,
  // A graph's plot grows with a legend taller than it, so its scales stay on it (ABA-474).
  size === 'tall' ? { minHeight: height } : { height },
  size === 'axis' || size === 'enemy'
    ? {}
    : { borderBottom: `1px solid ${theme.color.line.strong}` },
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
