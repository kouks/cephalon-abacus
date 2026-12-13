import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { subhead } from '@/ui/Band.css';

/** A section's name, as a band part's title. */
export const heading = subhead;

export const picker = style({ display: 'flex', flexDirection: 'column', gap: theme.space[4] });

export const section = style({ display: 'flex', flexDirection: 'column', gap: theme.space[1] });

/** Two columns of checkboxes where they fit, one on a phone. */
export const boxes = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(14rem, 1fr))',
  gap: `0 ${theme.space[5]}`,
});
