import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { container, frame } from '../Page.css';

export const strip = style([container, { paddingBottom: '104px' }]);

export const head = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'baseline',
  justifyContent: 'space-between',
  gap: `${theme.space[1]} ${theme.space[6]}`,
  marginBottom: theme.space[6],
});

/** Smaller than the page's section headings: the strip leads to them. */
export const heading = style({
  margin: 0,
  fontFamily: theme.font.display,
  fontSize: '24px',
  fontWeight: theme.weight.semibold,
  lineHeight: theme.leading.snug,
});

export const note = style({
  margin: 0,
  fontSize: '16px',
  lineHeight: theme.leading.snug,
  color: theme.color.text.secondary,
});

/** Three across at 1440px, one a row on a phone, never wider than the page. */
export const cards = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(360px, 100%), 1fr))',
  gap: theme.space[5],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** The build's name, a link stretched over its card, so the whole card opens it. */
export const link = style({
  color: 'inherit',
  textDecoration: 'none',
  outline: 'none',
  // Over the page's own link colours: the card's call takes the accent instead.
  selectors: { '&:hover': { color: 'inherit' } },
  '::after': { content: '""', position: 'absolute', inset: 0 },
});

const HOVERED = `&:has(${link}[data-hovered])`;
const FOCUSED = `&:has(${link}[data-focus-visible])`;

/** In the page's frame, its four parts level with those of the cards beside it; hovered, its border takes the control's line, and its link's focus rings it. */
export const card = style([
  frame,
  {
    position: 'relative',
    display: 'grid',
    gridRow: 'span 4',
    gridTemplateRows: 'subgrid',
    gap: theme.space[4],
    minWidth: 0,
    padding: theme.space[5],
    fontSize: theme.size.base,
    lineHeight: theme.leading.normal,
    selectors: {
      [HOVERED]: { borderColor: theme.color.line.control },
      [FOCUSED]: {
        outline: `${theme.focus.width} solid ${theme.color.accent.base}`,
        outlineOffset: theme.focus.offset,
      },
    },
  },
]);

export const name = style({
  margin: 0,
  fontFamily: theme.font.display,
  fontSize: theme.size.lg,
  fontWeight: theme.weight.semibold,
  lineHeight: 1.3,
});

export const secondary = style({ color: theme.color.text.secondary });

export const target = style([secondary, { margin: '2px 0 0', fontSize: theme.size.md }]);

/** The build and its target, and a battle group's formation at the end. */
export const top = style({
  display: 'flex',
  justifyContent: 'space-between',
  gap: theme.space[4],
});

export const metrics = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: theme.space[4],
  margin: 0,
});

export const metric = style({ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 });

export const label = style({
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.semibold,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});

export const value = style({
  margin: 0,
  fontFamily: theme.font.display,
  fontSize: theme.size.xl,
  fontWeight: theme.weight.semibold,
  lineHeight: theme.leading.snug,
  fontVariantNumeric: 'tabular-nums',
});

export const mods = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
  gap: '6px',
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** Hovered or focused by keyboard, the card's call takes the accent. */
export const call = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  fontWeight: theme.weight.semibold,
  selectors: {
    [`${card}:has(${link}[data-hovered]) &, ${card}:has(${link}[data-focus-visible]) &`]: {
      color: theme.color.accent.text,
    },
  },
});
