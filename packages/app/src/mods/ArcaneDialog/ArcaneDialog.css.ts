import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

import { cardHeight } from '../ModCard/ModCard.css';

/** Whole cards at the game's size, as many to a row as fit. */
export const list = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, 152px)',
  justifyContent: 'center',
  gap: theme.space[4],
  selectors: { '&[data-empty]': { display: 'block' } },
});

/** Each card as tall as its row's tallest, which a long text makes taller. */
export const item = style([
  focusRing,
  { borderRadius: theme.radius.card, cursor: 'pointer', vars: { [cardHeight]: '100%' } },
]);
