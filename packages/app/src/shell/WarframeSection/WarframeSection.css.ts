import { style } from '@vanilla-extract/css';

import { COLLAPSED_HEIGHT } from '@/mods/CardFrame.css';
import { cardHeight, cardWidth } from '@/mods/ModCard/ModCard.css';
import { theme } from '@/theme/Theme.css';

export const section = style({ display: 'flex', flexDirection: 'column', gap: theme.space[3] });

/** Its slots side by side, each as wide as a mod card in the grid. */
export const slots = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'start',
  gap: theme.space[4],
});

export const slot = style({
  flex: '0 1 13rem',
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[3],
});

/** A collapsed card's room, as a slot in the grid has, which it opens over; whole on a phone. */
export const card = style({
  position: 'relative',
  vars: { [cardWidth]: '100%', [cardHeight]: '100%' },
  '@media': { '(hover: hover)': { height: COLLAPSED_HEIGHT } },
});
