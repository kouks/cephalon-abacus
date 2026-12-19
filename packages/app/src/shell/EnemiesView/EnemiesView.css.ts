import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const view = style({ display: 'flex', flexDirection: 'column' });

/** The map beside the kinds, a rule between them, or over them where the screen is narrower. */
export const top = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 6fr) minmax(0, 7fr)',
  borderBottom: `1px solid ${theme.color.line.default}`,
  '@media': { 'screen and (max-width: 75rem)': { gridTemplateColumns: 'minmax(0, 46rem)' } },
});

export const part = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[2],
  minWidth: 0,
  padding: `${theme.space[3]} ${theme.space[5]} ${theme.space[4]}`,
  selectors: {
    [`${top} > & + &`]: { borderInlineStart: `1px solid ${theme.color.line.default}` },
  },
  '@media': {
    'screen and (max-width: 75rem)': {
      selectors: { [`${top} > & + &`]: { borderInlineStart: 'none' } },
    },
  },
});
