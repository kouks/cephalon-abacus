import { createVar, style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

const sub = createVar();
const chip = createVar();
const rule = createVar();
const gainInk = createVar();
const lossInk = createVar();
const accent = createVar();

/** A slot or a list sets these to fill its column, each card of a row as tall as the tallest (`CardFrame.css.ts`). */
export const cardWidth = createVar();
export const cardHeight = createVar();

const card = style({
  width: '100%',
  height: '100%',
  // The game's proportions at any width; a long description makes it taller still.
  aspectRatio: '152 / 200',
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  borderRadius: theme.radius.card,
  border: '1px solid',
  textAlign: 'left',
  fontFamily: theme.font.body,
  fontVariantNumeric: 'tabular-nums',
});

/** Each material paints the card and sets the colours its parts take. */
export const materials = styleVariants(theme.color.rarity, (r) => [
  card,
  {
    background: `${r.texture}, linear-gradient(165deg, ${r.from}, ${r.to})`,
    borderColor: r.edge,
    color: r.ink,
    vars: {
      [sub]: r.sub,
      [chip]: r.chip,
      [rule]: r.rule,
      [gainInk]: r.gain,
      [lossInk]: r.loss,
      [accent]: r.accent,
    },
  },
]);

export const head = style({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  gap: theme.space[1],
  padding: `${theme.space[3]} ${theme.space[2]} 0 ${theme.space[3]}`,
});

export const name = style({
  // A name of one long word (Counterbalance) breaks rather than push the drain off the card.
  minWidth: 0,
  overflowWrap: 'anywhere',
  hyphens: 'auto',
  fontFamily: theme.font.display,
  fontSize: theme.size.base,
  fontWeight: theme.weight.semibold,
  lineHeight: theme.leading.snug,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});

/** The drain tab: an arrow besides the colour, its polarity's too, where its slot halved or raised it. */
const drain = style({
  display: 'flex',
  alignItems: 'center',
  gap: '3px',
  flex: 'none',
  padding: '1px 5px',
  borderRadius: theme.radius.sm,
  background: chip,
  fontFamily: theme.font.display,
  fontSize: theme.size.md,
  fontWeight: theme.weight.semibold,
});
export const drains = styleVariants({
  neutral: [drain],
  matched: [drain, { color: gainInk, selectors: { '&::before': { content: '"▾"' } } }],
  mismatched: [drain, { color: lossInk, selectors: { '&::before': { content: '"▴"' } } }],
});

export const spacer = style({ flex: 1, minHeight: theme.space[4] });

export const body = style({
  display: 'flex',
  flexDirection: 'column',
  gap: '3px',
  padding: `0 ${theme.space[3]}`,
});

export const line = style({ fontSize: theme.size.sm, lineHeight: theme.leading.snug, color: sub });

/** A long description (Galvanized Savvy's) a size down, to fit the card. */
export const longLine = style([line, { fontSize: theme.size.xs }]);

export const marks = style({ display: 'flex', gap: theme.space[1], marginBottom: '2px' });

const mark = (size: string) =>
  style({
    width: size,
    height: size,
    transform: 'rotate(45deg)',
    boxSizing: 'border-box',
    border: `1px solid ${accent}`,
  });

export const dot = mark('6px');
export const dotOn = style([dot, { background: accent }]);

export const gain = style({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  margin: `${theme.space[2]} ${theme.space[2]} 0`,
  padding: '3px 7px',
  borderRadius: theme.radius.sm,
  background: chip,
});

export const gainLabel = style({ fontSize: theme.size.xs, color: sub });

export const gainValue = style({
  fontFamily: theme.font.display,
  fontSize: theme.size.base,
  fontWeight: theme.weight.bold,
  color: gainInk,
});

/** The strip under the rule: RankStep's 24px buttons, 2px clear of the rule and the edge. */
export const FOOT_HEIGHT = '28px';

/** The rank's pips, centred in the strip under the rule, which RankStep shares. */
export const pips = style({
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[1],
  height: FOOT_HEIGHT,
  margin: `${theme.space[2]} ${theme.space[3]} 0`,
  borderTop: `1px solid ${rule}`,
});

export const pip = mark('5px');
export const pipOn = style([pip, { background: accent }]);
