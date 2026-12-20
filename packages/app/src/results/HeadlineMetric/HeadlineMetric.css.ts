import { createVar, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

/** The cell's ground, which the bead's ring is cut from: the band's, or raised where it is set so. */
export const ground = createVar();

/** Where the median falls along the track, from p10 to p90. */
export const at = createVar();

/** A cell of the results band. */
export const metric = style({
  vars: { [ground]: theme.color.surface.panel },
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  minWidth: 0,
  margin: 0,
  padding: `${theme.space[4]} ${theme.space[5]}`,
});

export const label = style({
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});

export const value = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'baseline',
  gap: theme.space[2],
  margin: 0,
  color: theme.color.text.primary,
  fontSize: theme.size.xxl,
  fontWeight: theme.weight.bold,
  lineHeight: theme.leading.snug,
  fontVariantNumeric: 'tabular-nums',
});

export const change = style({
  margin: 0,
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
});

/** The strip and the note after it, or the note alone: one line; a cell too narrow has the note under. */
export const line = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  columnGap: theme.space[4],
  minHeight: '20px',
  margin: 0,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontVariantNumeric: 'tabular-nums',
});

export const strip = style([
  focusRing,
  {
    display: 'flex',
    flex: '0 1 auto',
    alignItems: 'center',
    gap: theme.space[2],
    minWidth: 0,
    padding: 0,
    border: 'none',
    borderRadius: theme.radius.sm,
    background: 'none',
    color: 'inherit',
    font: 'inherit',
    // The track would squeeze its ends, "8.2 s" onto two lines.
    whiteSpace: 'nowrap',
    cursor: 'help',
  },
]);

export const track = style({
  position: 'relative',
  flex: '0 1 200px',
  minWidth: '48px',
  height: '4px',
  borderRadius: '2px',
  background: theme.color.line.control,
});

/** The median: 10px, ringed in the cell's ground so it stands clear of the track. */
export const bead = style({
  position: 'absolute',
  left: at,
  top: '50%',
  boxSizing: 'content-box',
  width: '10px',
  height: '10px',
  margin: '-7px 0 0 -7px',
  border: `2px solid ${ground}`,
  borderRadius: '50%',
  background: theme.color.text.primary,
});

export const tipTitle = style({ display: 'block', color: theme.color.text.secondary });
