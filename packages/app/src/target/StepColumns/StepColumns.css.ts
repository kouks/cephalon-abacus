import { createVar, style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** Below this, the columns stack: a phone, or a narrow window. */
export const NARROW = 'screen and (max-width: 60rem)';

/** How many columns share the width between the first and the aside. */
export const middle = createVar();

/**
 * The first step, those after it and the aside, each in a track of its own from the start, so none
 * moves as the next opens. As tall as the dialog's body, so its lists can fill it; stacked, as tall
 * as they are.
 */
export const columns = style({
  display: 'grid',
  gridTemplateColumns: `15.5rem repeat(${middle}, minmax(0, 1fr)) 22.5rem`,
  gridTemplateRows: 'minmax(0, 1fr)',
  height: '100%',
  '@media': {
    [NARROW]: { gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: 'none', height: 'auto' },
  },
});

/** A rule between each, flush with the dialog's edges. */
export const column = style({
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  minHeight: 0,
  selectors: { '& + &': { borderInlineStart: `1px solid ${theme.color.line.default}` } },
  '@media': {
    [NARROW]: {
      selectors: {
        '& + &': {
          borderInlineStart: 'none',
          borderBlockStart: `1px solid ${theme.color.line.default}`,
        },
      },
    },
  },
});

export const aside = style([column, { background: theme.color.surface.raised }]);

/** The aside's content, which scrolls on its own where it is taller than the lists. */
export const setup = style({
  flex: 1,
  minHeight: 0,
  overflow: 'auto',
  padding: theme.space[5],
  '@media': { [NARROW]: { overflow: 'visible' } },
});

/** A column's head, all of one height, so they line up as one band along the top. */
export const step = style({
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[2],
  flex: 'none',
  height: '48px',
  boxSizing: 'border-box',
  padding: `0 ${theme.space[3]} 0 ${theme.space[5]}`,
  borderBlockEnd: `1px solid ${theme.color.line.default}`,
});

const number = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flex: 'none',
  width: '20px',
  height: '20px',
  borderRadius: '50%',
  fontSize: theme.size.xs,
  fontWeight: theme.weight.semibold,
  lineHeight: theme.leading.tight,
});

/** A step's number: lit once it is open, an outline while it is shut. */
export const numbers = styleVariants({
  open: [number, { background: theme.color.accent.wash, color: theme.color.accent.onWash }],
  shut: [
    number,
    { boxShadow: `inset 0 0 0 1px ${theme.color.line.strong}`, color: theme.color.text.muted },
  ],
});

export const title = style({
  flex: 'none',
  margin: 0,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.semibold,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});

export const pick = style({
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  fontWeight: theme.weight.medium,
});

export const next = style({
  display: 'flex',
  flex: 'none',
  marginInlineStart: 'auto',
  color: theme.color.text.muted,
});
