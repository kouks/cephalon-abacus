import { style } from '@vanilla-extract/css';

import { COLLAPSED_HEIGHT } from '@/mods/CardFrame.css';
import { cardHeight, cardWidth } from '@/mods/ModCard/ModCard.css';
import { SIDE_UNDER, SLOT_WIDTH, TWO_A_ROW } from '@/mods/ModGrid/ModGrid.css';
import { theme } from '@/theme/Theme.css';

/** A part of the weapon's band, under the mod slots, a rule over it. */
export const section = style({
  display: 'flex',
  flexDirection: 'column',
  borderTop: `1px solid ${theme.color.line.default}`,
});

/** Its chevron as far in as the band's other fold buttons, its title lined up with the slots. */
export const head = style({
  padding: `${theme.space[3]} ${theme.space[5]} ${theme.space[2]} ${theme.space[3]}`,
});

/** As wide as the mod grid above it, so its slots take the grid's columns. */
export const body = style({
  containerType: 'inline-size',
  padding: `0 ${theme.space[5]} ${theme.space[5]}`,
});

/** Its slots in the mod slots' first three columns, as they stand at each width. */
export const slots = style({
  display: 'grid',
  gridTemplateColumns: `repeat(3, ${SLOT_WIDTH})`,
  alignItems: 'start',
  gap: theme.space[3],
  '@media': {
    [SIDE_UNDER]: { gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' },
    [TWO_A_ROW]: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
  },
});

export const slot = style({
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[2],
});

/** A collapsed card's room, as a slot in the grid has, which it opens over; whole on a phone. */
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
