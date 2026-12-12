import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** Turn all on and Turn all off, over the rows. */
export const all = style({ display: 'flex', flexWrap: 'wrap', gap: theme.space[2] });

export const rows = style({ display: 'flex', flexDirection: 'column' });

/** Kills elsewhere, under the rows whose stacks it earns again. */
export const kills = style({
  paddingTop: theme.space[3],
  borderTop: `1px solid ${theme.color.line.default}`,
});
