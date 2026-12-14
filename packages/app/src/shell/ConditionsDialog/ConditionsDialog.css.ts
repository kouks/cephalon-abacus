import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

const PHONE = 'screen and (max-width: 40rem)';

/** Combat and Effort side by side, a rule between them the tab's height; stacked on a phone. */
export const halves = style({
  flex: 1,
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  '@media': { [PHONE]: { flex: 'none', gridTemplateColumns: 'minmax(0, 1fr)' } },
});

/**
 * Every buff to tick, then those in the fight, a rule between them the tab's height. The tab takes
 * the room under the tabs and no more (`contain: size`), so the list and those in the fight scroll
 * each on their own, and a buff ticked far down shows its chip (ABA-402). On a phone, where they
 * stack, each would get too little room: the dialog scrolls instead.
 */
export const buffs = style({
  flex: 1,
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 21.25rem',
  gridTemplateRows: 'minmax(0, 1fr)',
  contain: 'size',
  '@media': {
    [PHONE]: {
      flex: 'none',
      gridTemplateColumns: 'minmax(0, 1fr)',
      gridTemplateRows: 'none',
      contain: 'none',
    },
  },
});

export const all = style({ minWidth: 0 });

/** Positioned, as a scroll box, so the hidden inputs of its controls scroll with them. */
export const chosen = style({
  position: 'relative',
  minWidth: 0,
  overflowY: 'auto',
  borderLeft: `1px solid ${theme.color.line.default}`,
  '@media': {
    [PHONE]: {
      overflowY: 'visible',
      borderLeft: 0,
      borderTop: `1px solid ${theme.color.line.default}`,
    },
  },
});
