import { style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

const LEADING = 1.15;

const tile = style({
  display: 'flex',
  alignItems: 'center',
  boxSizing: 'border-box',
  minWidth: 0,
  height: '38px',
  paddingInline: '7px',
  border: '1px solid',
  borderRadius: theme.radius.sm,
});

/** Each material paints the tile as it paints the mod's card: its edge, body, texture and ink. */
export const materials = styleVariants(theme.color.rarity, (r) => [
  tile,
  {
    background: `${r.texture}, linear-gradient(165deg, ${r.from}, ${r.to})`,
    borderColor: r.edge,
    color: r.ink,
  },
]);

/** An empty slot: the same box, dashed, as the app's empty slot is. */
export const empty = style([
  tile,
  { borderStyle: 'dashed', borderColor: theme.color.line.control },
]);

/** Two lines at most: a longer name is cut at the second's foot. */
export const name = style({
  maxHeight: `calc(2em * ${LEADING})`,
  overflow: 'hidden',
  hyphens: 'auto',
  fontFamily: theme.font.display,
  fontSize: theme.size.xs,
  fontWeight: theme.weight.semibold,
  lineHeight: LEADING,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});
