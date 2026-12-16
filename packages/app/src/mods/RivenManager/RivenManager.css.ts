import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

import { collapsedHeight, holdsOpen } from '../CardFrame.css';
import { cardHeight, cardWidth } from '../ModCard/ModCard.css';
import { TWO_A_ROW } from '../ModGrid/ModGrid.css';

/** Export and Import, side by side. */
export const tools = style({ display: 'flex', gap: theme.space[2] });

export const body = style({ display: 'flex', flexDirection: 'column', gap: theme.space[5] });

export const how = style({ margin: 0, color: theme.color.text.secondary });

/** Three a row, two on a phone, each collapsed, as the mod picker's are, till it opens. */
export const list = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gap: theme.space[4],
  vars: { [collapsedHeight]: '6.25rem' },
  '@media': { [TWO_A_ROW]: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' } },
});

/** A riven's slot: its card fills it, and its bin sits on its corner, which keeps it open. */
export const riven = style([
  focusRing,
  holdsOpen,
  {
    position: 'relative',
    minWidth: 0,
    borderRadius: theme.radius.card,
    vars: { [cardWidth]: '100%', [cardHeight]: '100%' },
  },
]);
