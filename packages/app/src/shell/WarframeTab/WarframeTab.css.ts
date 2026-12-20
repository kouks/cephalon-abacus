import { style } from '@vanilla-extract/css';

import { COLLAPSED_HEIGHT } from '@/mods/CardFrame.css';
import { cardHeight, cardWidth } from '@/mods/ModCard/ModCard.css';
import { theme } from '@/theme/Theme.css';

const PHONE = 'screen and (max-width: 40rem)';

/** The aura, arcanes and shards, then the stats in a column of their own, a rule between; stacked on a phone. */
export const columns = style({
  flex: 1,
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 20rem',
  '@media': { [PHONE]: { flex: 'none', gridTemplateColumns: 'minmax(0, 1fr)' } },
});

/** Three slots side by side, two a row on a phone. */
export const slots = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  alignItems: 'start',
  gap: theme.space[3],
  '@media': { [PHONE]: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' } },
});

/** Five shards side by side, three a row on a phone. */
export const shards = style([
  slots,
  {
    gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
    '@media': { [PHONE]: { gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' } },
  },
]);

export const slot = style({
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[2],
});

/** A collapsed card's room, which it opens over; whole on a phone. */
export const card = style({
  position: 'relative',
  vars: { [cardWidth]: '100%', [cardHeight]: '100%' },
  '@media': { '(hover: hover)': { height: COLLAPSED_HEIGHT } },
});

/** An empty slot, as tall as a collapsed card. */
export const empty = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: COLLAPSED_HEIGHT,
  boxSizing: 'border-box',
  border: `1px dashed ${theme.color.line.strong}`,
  borderRadius: theme.radius.card,
  color: theme.color.text.muted,
  fontSize: theme.size.md,
});

/** An empty arcane's: its dashed hexagon where a card's is. */
export const emptyArcane = style([
  empty,
  {
    flexDirection: 'column',
    justifyContent: 'flex-start',
    gap: theme.space[4],
    paddingTop: theme.space[2],
  },
]);

export const stats = style({
  minWidth: 0,
  borderLeft: `1px solid ${theme.color.line.default}`,
  '@media': {
    [PHONE]: { borderLeft: 0, borderTop: `1px solid ${theme.color.line.default}` },
  },
});

/** Two fields a row. */
export const fields = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: theme.space[3],
});
