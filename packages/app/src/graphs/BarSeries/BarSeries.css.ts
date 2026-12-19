import { createVar, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

/** A segment's colour, which each sets on itself. */
export const segmentColor = createVar();

export const plot = style({ position: 'absolute', inset: 0, cursor: 'pointer' });

/** Bars that pick nothing: the overview's, under its window. */
export const still = style({ position: 'absolute', inset: 0 });

/**
 * The slider's track lies over the bars and leaves the pointer to the plot under it. React Aria
 * makes it relative, so it takes the plot's height.
 */
export const track = style({ height: '100%', pointerEvents: 'none' });

/** What a bar dealt, its parts stacked from the bottom, a gap kept to each side of it. */
export const bar = style({
  position: 'absolute',
  bottom: 0,
  boxSizing: 'border-box',
  minWidth: '2px',
  paddingInline: '1px',
  display: 'flex',
  flexDirection: 'column-reverse',
  // A phone's plot is too narrow for the gaps: bars a pixel or two wide would be all gap.
  '@media': { 'screen and (max-width: 40rem)': { paddingInline: 0 } },
});

export const segment = style({ display: 'block', flex: 'none', background: segmentColor });

/** DoT: stripes of its status's colour. */
export const hatched = style([
  segment,
  { background: `repeating-linear-gradient(135deg, ${segmentColor} 0 2px, transparent 2px 5px)` },
]);

/** Runs apart from the others: an outline of its colour. */
export const outlined = style([
  segment,
  { background: 'none', boxShadow: `inset 0 0 0 1px ${segmentColor}` },
]);

/** The slider's thumb, over the bar it's on: outlined once picked, so it shows by shape too. */
export const thumb = style([focusRing, { top: 0, bottom: 0, minWidth: '2px' }]);

export const picked = style([
  thumb,
  { outline: `2px solid ${theme.color.text.primary}`, outlineOffset: '1px' },
]);

/** The bar under the pointer, in words, beside it. */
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

export const tipTitle = style({ color: theme.color.text.muted });

export const tipRows = style({ display: 'flex', flexDirection: 'column', gap: '2px', margin: 0 });

export const tipRow = style({
  display: 'flex',
  justifyContent: 'space-between',
  gap: theme.space[4],
  fontVariantNumeric: 'tabular-nums',
});

/** What the shot inflicted, under its parts, a rule between. */
export const tipNote = style({
  selectors: {
    [`${tipRow}:not(&) + &`]: {
      marginBlockStart: theme.space[1],
      paddingBlockStart: theme.space[1],
      borderTop: `1px solid ${theme.color.line.subtle}`,
    },
  },
});

export const tipSwatch = style({
  display: 'inline-block',
  width: theme.space[2],
  height: theme.space[2],
  marginInlineEnd: theme.space[1],
  borderRadius: theme.radius.sm,
});

export const tipDetail = style({ color: theme.color.text.muted });
