import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** Its fold button as far in as the band's others, its title with the parts' edge. */
export const head = style({
  padding: `${theme.space[2]} ${theme.space[5]} ${theme.space[2]} ${theme.space[3]}`,
});

export const open = style([head, { borderBottom: `1px solid ${theme.color.line.default}` }]);

/**
 * Four parts side by side, each in its own column however long another's list grows (ABA-262), a
 * rule between them; two a row where four would squeeze their fields, one on a phone.
 */
export const parts = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
  '@media': {
    'screen and (max-width: 75rem)': { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
    'screen and (max-width: 40rem)': { gridTemplateColumns: 'minmax(0, 1fr)' },
  },
});

export const chips = style({ display: 'flex', flexDirection: 'column', gap: theme.space[2] });
