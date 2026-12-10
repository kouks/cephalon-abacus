import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** Its cards side by side as the page has room, each at least as wide as a phone. */
export const section = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 22rem), 1fr))',
  alignItems: 'start',
  gap: theme.space[4],
});

export const chips = style({ display: 'flex', flexDirection: 'column', gap: theme.space[2] });
