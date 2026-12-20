import { style, styleVariants } from '@vanilla-extract/css';

import { TWO_A_ROW } from '@/mods/ModGrid/ModGrid.css';
import { theme } from '@/theme/Theme.css';

const CAPS = {
  fontFamily: theme.font.display,
  fontWeight: theme.weight.semibold,
  lineHeight: theme.leading.snug,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
} as const;

/** Nothing in it takes focus, so it does, for the keyboard to scroll it where it doesn't fit. */
export const review = style({
  outline: 'none',
  selectors: {
    '&:focus-visible': {
      outline: `${theme.focus.width} solid ${theme.color.accent.base}`,
      outlineOffset: theme.focus.offset,
    },
  },
});

/** The weapon read, or the build's and the one read. */
export const heading = style({
  ...CAPS,
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.space[2],
  margin: `0 0 ${theme.space[3]}`,
  fontSize: theme.size.base,
});

const TWO = 'repeat(2, minmax(0, 1fr))';

/**
 * The eight mods, four a row, then a rule and the arcane over the exilus, as ModGrid lays them;
 * two a row on a phone, the arcane and exilus under them.
 */
export const tiles = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 96px',
  gap: theme.space[2],
  '@media': { [TWO_A_ROW]: { gridTemplateColumns: 'minmax(0, 1fr)' } },
});

const list = { display: 'grid', gap: theme.space[2], margin: 0, padding: 0, listStyle: 'none' };

export const mods = style({
  ...list,
  gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
  '@media': { [TWO_A_ROW]: { gridTemplateColumns: TWO } },
});

export const side = style({
  ...list,
  paddingLeft: theme.space[2],
  borderLeft: `1px solid ${theme.color.line.default}`,
  '@media': { [TWO_A_ROW]: { gridTemplateColumns: TWO, paddingLeft: 0, borderLeft: 0 } },
});

const tile = style({
  position: 'relative',
  minWidth: 0,
  height: '84px',
  boxSizing: 'border-box',
  padding: `${theme.space[2]} 6px`,
  border: '1px solid',
  borderRadius: theme.radius.card,
});

/** A mod's tile, on its card's material. */
export const materials = styleVariants(theme.color.rarity, (r) => [
  tile,
  {
    background: `${r.texture}, linear-gradient(165deg, ${r.from}, ${r.to})`,
    borderColor: r.edge,
    color: r.ink,
  },
]);

/** A slot with nothing read in it. */
export const empty = style([tile, { borderStyle: 'dashed', borderColor: theme.color.line.strong }]);

/** A name read as the closest the library has: after the materials, so its border wins. */
export const inexact = style({ borderColor: theme.color.feedback.warning });

export const name = style({
  ...CAPS,
  display: 'block',
  overflowWrap: 'anywhere',
  fontSize: theme.size.sm,
});

/** ModSlot's badge, in the warning colour. */
const badge = style({
  display: 'grid',
  placeItems: 'center',
  width: '24px',
  height: '24px',
  borderRadius: '50%',
  background: theme.color.feedback.warning,
  color: theme.color.text.inverse,
});

export const corner = style([
  badge,
  {
    position: 'absolute',
    top: `calc(-1 * ${theme.space[2]})`,
    left: `calc(-1 * ${theme.space[2]})`,
  },
]);

export const lines = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  margin: `${theme.space[4]} 0 0`,
  padding: 0,
  listStyle: 'none',
  color: theme.color.text.secondary,
  fontSize: theme.size.md,
});

/** With the legend, each line starts after its badge. */
export const legendLines = style([lines, { paddingLeft: '32px' }]);

export const legend = style({ position: 'relative', display: 'flex', alignItems: 'center' });

export const legendBadge = style([badge, { position: 'absolute', left: '-32px' }]);
