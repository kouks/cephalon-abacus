import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

/** Where its parts stack: a phone, and a tablet held upright. */
const NARROW = 'screen and (max-width: 60rem)';

/** Where it is, its step, what passes it and its close button on a line; stacked where narrow. */
const line = style({
  display: 'grid',
  gridTemplateColumns: '264px minmax(0, 1fr) auto auto',
  gridTemplateAreas: '"where step actions close"',
  alignItems: 'center',
  columnGap: theme.space[8],
  boxSizing: 'border-box',
  minHeight: '88px',
  padding: `${theme.space[3]} ${theme.space[6]}`,
  borderTop: `1px solid ${theme.color.line.strong}`,
  background: theme.color.surface.raised,
  '@media': {
    [NARROW]: {
      gridTemplateColumns: 'minmax(0, 1fr) auto auto',
      gridTemplateAreas:
        '"part count close" "pips pips pips" "step step step" "actions actions actions"',
      gap: 0,
      padding: `${theme.space[2]} ${theme.space[4]} ${theme.space[4]}`,
    },
  },
});

/** F6 focuses it whole. */
export const bar = style([focusRing, line]);

/** Its part over its pips and count; where narrow, each takes a place of its own in the bar. */
export const where = style({
  gridArea: 'where',
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: `${theme.space[2]} ${theme.space[3]}`,
  '@media': { [NARROW]: { display: 'contents' } },
});

export const part = style({
  flex: '1 1 100%',
  '@media': { [NARROW]: { gridArea: 'part' } },
});

export const pips = style({
  display: 'flex',
  gap: theme.space[2],
  '@media': { [NARROW]: { gridArea: 'pips', marginTop: theme.space[1] } },
});

export const group = style({ display: 'flex', gap: '3px' });

export const pip = style({
  width: '10px',
  height: '6px',
  borderRadius: '1px',
  background: theme.color.line.control,
  selectors: {
    '&[data-state="done"]': { background: theme.color.accent.base },
    '&[data-state="current"]': {
      background: 'none',
      boxShadow: `inset 0 0 0 1.5px ${theme.color.accent.base}`,
    },
  },
});

export const count = style({
  color: theme.color.text.secondary,
  fontSize: theme.size.md,
  fontVariantNumeric: 'tabular-nums',
  '@media': { [NARROW]: { gridArea: 'count', marginInlineStart: theme.space[3] } },
});

export const step = style({
  gridArea: 'step',
  maxWidth: '760px',
  '@media': { [NARROW]: { margin: `${theme.space[3]} 0` } },
});

export const title = style({
  margin: 0,
  fontFamily: theme.font.display,
  fontSize: theme.size.lg,
  fontWeight: theme.weight.semibold,
  lineHeight: theme.leading.snug,
});

export const text = style({ margin: '2px 0 0', color: theme.color.text.secondary });

/** With no close button after them, they end where it would. */
export const actions = style({
  gridArea: 'actions',
  display: 'flex',
  gap: theme.space[2],
  selectors: { '&:last-child': { gridColumnEnd: 'close' } },
});

/** After a rule on the line. */
export const close = style({
  gridArea: 'close',
  marginInlineStart: `calc(-1 * ${theme.space[4]})`,
  paddingInlineStart: theme.space[3],
  borderInlineStart: `1px solid ${theme.color.line.strong}`,
  '@media': {
    [NARROW]: { marginInlineStart: theme.space[3], paddingInlineStart: 0, borderInlineStart: 0 },
  },
});
