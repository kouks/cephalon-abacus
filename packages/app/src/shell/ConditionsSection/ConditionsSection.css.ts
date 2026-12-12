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

const PHONE = 'screen and (max-width: 40rem)';

/**
 * The buffs' room: what the band's other parts leave it, at least 16rem, adding no height of its
 * own, so a long list scrolls and the band stays as tall as its parts (ABA-304). Stacked on a phone,
 * the list grows and the page scrolls: a scroll inside a scroll traps a thumb.
 */
export const chipsFrame = style({
  position: 'relative',
  flex: '1 1 auto',
  minHeight: '16rem',
  '@media': { [PHONE]: { position: 'static', minHeight: 0 } },
});

export const chips = style({
  position: 'absolute',
  inset: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[2],
  overflowY: 'auto',
  overscrollBehavior: 'contain',
  '@media': { [PHONE]: { position: 'static', overflowY: 'visible' } },
});
