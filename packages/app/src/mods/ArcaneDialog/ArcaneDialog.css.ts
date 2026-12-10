import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

/** Whole cards at the game's size, as many to a row as fit. */
export const list = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, 152px)',
  justifyContent: 'center',
  gap: theme.space[4],
  selectors: { '&[data-empty]': { display: 'block' } },
});

export const item = style([focusRing, { borderRadius: theme.radius.card, cursor: 'pointer' }]);
