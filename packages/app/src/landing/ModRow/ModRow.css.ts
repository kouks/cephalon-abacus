import { style } from '@vanilla-extract/css';

import { collapsedHeight } from '@/mods/CardFrame.css';
import { cardHeight, cardWidth } from '@/mods/ModCard/ModCard.css';
import { theme } from '@/theme/Theme.css';

/** The picker's cards, 208px wide and short with no gain to show, as many a row as fit. */
export const row = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, 208px)',
  gap: theme.space[3],
  margin: 0,
  padding: theme.space[5],
  listStyle: 'none',
  vars: { [cardWidth]: '208px', [cardHeight]: '100%', [collapsedHeight]: '6.25rem' },
});

export const item = style({ display: 'flex' });
