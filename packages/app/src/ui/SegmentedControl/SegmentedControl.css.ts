import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { focusRing, TOUCH } from '../Control.css';

export const root = style({
  display: 'inline-flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.space[2],
});

export const group = style({
  display: 'inline-flex',
  flexWrap: 'wrap',
  gap: '2px',
  padding: '3px',
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.lg,
  background: theme.color.surface.ground,
});

/** A list, as wide as its column. */
export const list = style([
  root,
  { display: 'flex', flexDirection: 'column', alignItems: 'stretch' },
]);

export const column = style([group, { display: 'flex', flexDirection: 'column' }]);

/** The chosen segment has a lighter fill, primary text and an edge, so colour isn't the only sign. */
export const segment = style([
  focusRing,
  {
    height: theme.control.sm,
    padding: `0 ${theme.space[3]}`,
    border: 0,
    borderRadius: theme.radius.sm,
    background: 'transparent',
    color: theme.color.text.muted,
    font: 'inherit',
    cursor: 'pointer',
    transition: `background-color ${theme.motion.fast} ease`,
    selectors: {
      '&[data-hovered]': { color: theme.color.text.primary },
      '&[data-selected]': {
        background: theme.color.surface.selected,
        boxShadow: `inset 0 0 0 1px ${theme.color.line.control}`,
        color: theme.color.text.primary,
        fontWeight: theme.weight.medium,
      },
      '&[data-disabled]': { cursor: 'not-allowed', color: theme.color.text.muted },
      // A long name wraps in a narrow list, its row growing with it.
      [`${column} > &`]: {
        height: 'auto',
        minHeight: theme.control.sm,
        paddingBlock: theme.space[1],
        textAlign: 'start',
      },
    },
    '@media': {
      [TOUCH]: {
        height: theme.control.lg,
        selectors: { [`${column} > &`]: { minHeight: theme.control.lg } },
      },
    },
  },
]);

export const reason = style({ color: theme.color.text.muted, fontSize: theme.size.sm });

/** Cards in one frame, a rule between each. */
export const cards = style({
  display: 'flex',
  flexWrap: 'wrap',
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.md,
  overflow: 'hidden',
  background: theme.color.surface.raised,
});

/** Cards flush with the row they fill, which draws the frame: each as tall as the row. */
export const flushCards = style({ display: 'flex', alignSelf: 'stretch' });

/** The chosen card is washed in the accent, with a bar along its foot, so colour isn't the only sign. */
export const card = style([
  focusRing,
  {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '1px',
    // A least width, not a basis, which a browser's sizing of the row can leave out and wrap them.
    flex: '1 0 auto',
    minWidth: '10.75rem',
    padding: '7px 14px',
    border: 0,
    borderLeft: `1px solid ${theme.color.line.strong}`,
    marginLeft: '-1px',
    background: 'transparent',
    color: theme.color.text.primary,
    font: 'inherit',
    textAlign: 'start',
    cursor: 'pointer',
    selectors: {
      '&[data-hovered]': { background: theme.color.surface.hover },
      '&[data-selected]': {
        background: theme.color.accent.wash,
        boxShadow: `inset 0 -2px 0 ${theme.color.accent.base}`,
      },
      [`${flushCards} > &`]: {
        flex: 'none',
        justifyContent: 'center',
        minWidth: '13rem',
        padding: `0 ${theme.space[5]} 0 ${theme.space[4]}`,
        marginLeft: 0,
      },
    },
    '@media': { [TOUCH]: { minHeight: theme.control.lg } },
  },
]);

export const cardLabel = style({
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[2],
  color: theme.color.text.muted,
  fontFamily: theme.font.display,
  fontSize: theme.size.xs,
  fontWeight: theme.weight.semibold,
  letterSpacing: theme.tracking.caps,
  lineHeight: '14px',
  textTransform: 'uppercase',
  selectors: { [`${card}[data-selected] &`]: { color: theme.color.accent.text } },
});

export const cardDetail = style({
  fontSize: theme.size.md,
  lineHeight: '18px',
  whiteSpace: 'nowrap',
  fontVariantNumeric: 'tabular-nums',
  selectors: {
    [`${card}[data-selected] &`]: {
      color: theme.color.accent.onWash,
      fontWeight: theme.weight.semibold,
    },
  },
});
