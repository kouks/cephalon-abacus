import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const picks = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.space[2],
  minHeight: '1lh',
  margin: 0,
  padding: 0,
  listStyle: 'none',
  color: theme.color.text.secondary,
  fontSize: theme.size.md,
});

/** "Grineer › Lancer": each pick after the first follows a chevron. */
export const pick = style({
  selectors: {
    '& + &::before': { content: '"›"', marginRight: theme.space[2], color: theme.color.text.muted },
  },
});

/** Below this, the columns stack: a phone, or a narrow window. */
export const NARROW = 'screen and (max-width: 60rem)';

/** As tall as the dialog's body, so its lists can fill it; stacked, as tall as they are. */
export const steps = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[3],
  height: '100%',
  '@media': { [NARROW]: { height: 'auto' } },
});

/**
 * The kind, two steps after it and the aside, each in a track of its own from the start, so none
 * moves as the next opens; a rule between each. Stacked where they don't fit.
 */
export const columns = style({
  display: 'grid',
  flex: 1,
  gridTemplateColumns: '15rem repeat(2, minmax(0, 1fr)) 20rem',
  gridTemplateRows: 'minmax(0, 1fr)',
  alignItems: 'stretch',
  minHeight: 0,
  '@media': {
    [NARROW]: {
      gridTemplateColumns: 'minmax(0, 1fr)',
      gridTemplateRows: 'none',
      rowGap: theme.space[5],
    },
  },
});

export const column = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[2],
  minWidth: 0,
  minHeight: 0,
  paddingInline: theme.space[5],
  selectors: {
    '&:first-child': { paddingInlineStart: 0 },
    '& + &': { borderInlineStart: `1px solid ${theme.color.line.default}` },
  },
  '@media': {
    [NARROW]: {
      paddingInline: 0,
      selectors: { '& + &': { borderInlineStart: 'none' } },
    },
  },
});

/**
 * The last track, whichever steps are open, with its rule. It scrolls on its own where it is taller
 * than the lists, with room inside for a focus ring.
 */
export const aside = style({
  gridColumn: '4',
  gridRow: '1',
  minWidth: 0,
  overflow: 'auto',
  marginBlock: `calc(-1 * ${theme.space[1]})`,
  padding: `${theme.space[1]} ${theme.space[1]} ${theme.space[1]} ${theme.space[5]}`,
  borderInlineStart: `1px solid ${theme.color.line.default}`,
  '@media': {
    [NARROW]: {
      gridColumn: 'auto',
      gridRow: 'auto',
      overflow: 'visible',
      marginBlock: 0,
      padding: 0,
      borderInlineStart: 'none',
    },
  },
});

export const title = style({
  margin: 0,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.semibold,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});
