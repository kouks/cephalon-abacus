import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

const FOUR = 'repeat(4, minmax(0, 1fr))';
const TWO = 'repeat(2, minmax(0, 1fr))';

/** The slots fill the width, the side column one slot wide: five slots, the gaps and the rule. */
export const grid = style({
  containerType: 'inline-size',
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) auto',
  gap: `${theme.space[4]} ${theme.space[6]}`,
  '@media': { '(max-width: 960px)': { gridTemplateColumns: 'minmax(0, 1fr)' } },
});

export const slots = style({
  display: 'grid',
  gridTemplateColumns: FOUR,
  gap: theme.space[3],
  '@media': { '(max-width: 720px)': { gridTemplateColumns: TWO } },
});

/** The arcane and exilus slots, set off by a rule; under the others, in their columns, on a phone. */
export const side = style({
  display: 'grid',
  alignContent: 'start',
  width: `calc((100cqw - 3 * ${theme.space[3]} - 2 * ${theme.space[6]} - 1px) / 5)`,
  gap: theme.space[3],
  paddingLeft: theme.space[6],
  borderLeft: `1px solid ${theme.color.line.default}`,
  '@media': {
    '(max-width: 960px)': {
      width: 'auto',
      gridTemplateColumns: FOUR,
      paddingLeft: 0,
      borderLeft: 0,
    },
    '(max-width: 720px)': { gridTemplateColumns: TWO },
  },
});
