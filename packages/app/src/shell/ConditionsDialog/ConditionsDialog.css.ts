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

/** Every buff to tick, then those in the fight, a rule between them the tab's height. */
export const buffs = style({
  flex: 1,
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 3fr) minmax(0, 2fr)',
  '@media': { [PHONE]: { flex: 'none', gridTemplateColumns: 'minmax(0, 1fr)' } },
});

export const all = style({ padding: `${theme.space[4]} ${theme.space[5]}`, minWidth: 0 });

export const chosen = style({
  minWidth: 0,
  borderLeft: `1px solid ${theme.color.line.default}`,
  '@media': {
    [PHONE]: { borderLeft: 0, borderTop: `1px solid ${theme.color.line.default}` },
  },
});
