import { createVar, style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const sub = createVar();
const chip = createVar();
export const rule = createVar();
const gainInk = createVar();
const lossInk = createVar();
export const accent = createVar();

/** A slot or a list sets these to fill its column, each card of a row as tall as the tallest (`CardFrame.css.ts`). */
export const cardWidth = createVar();
export const cardHeight = createVar();

const card = style({
  width: '100%',
  // No wider than its frame, and as tall, or taller for a long text.
  minWidth: 0,
  alignSelf: 'stretch',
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

/** An arcane's card is the app's own panel: its rarity is on its hexagon (ABA-237). */
export const arcanes = styleVariants(theme.color.rarity, (r) => [
  card,
  {
    background: theme.color.surface.panel,
    borderColor: theme.color.line.default,
    color: theme.color.text.primary,
    vars: { [sub]: theme.color.text.secondary, [accent]: r.onPanel },
    // It leans as a mod's card does, without the glare, which would be a smudge on a plain panel.
    selectors: { '&&::after': { background: 'none' } },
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

export const gain = style({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  margin: `${theme.space[2]} ${theme.space[2]} 0`,
  padding: '3px 7px',
  borderRadius: theme.radius.sm,
  background: chip,
});

/** An arcane's: a line under its name, centred as the rest of it is. */
export const arcaneGain = style({
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'baseline',
  gap: theme.space[1],
  padding: `2px 0 ${theme.space[2]}`,
  vars: { [gainInk]: theme.color.rarity.common.gain },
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
