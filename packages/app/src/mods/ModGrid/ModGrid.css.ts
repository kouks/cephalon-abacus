import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

const FOUR = 'repeat(4, minmax(0, 1fr))';
const TWO = 'repeat(2, minmax(0, 1fr))';

/**
 * A slot's width in a container 100cqw wide: five slots, three gaps between four, the two either
 * side of the rule, and the rule. What lines up under the slots (the Warframe's) takes it too.
 */
export const SLOT_WIDTH = `calc((100cqw - 3 * ${theme.space[3]} - 2 * ${theme.space[6]} - 1px) / 5)`;

/** Where the side column goes under the others, and where the slots go two a row. */
export const SIDE_UNDER = '(max-width: 960px)';
export const TWO_A_ROW = '(max-width: 720px)';

/** The slots fill the width, the side column one slot wide: five slots, the gaps and the rule. */
export const grid = style({
  containerType: 'inline-size',
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) auto',
  gap: `${theme.space[4]} ${theme.space[6]}`,
  '@media': { [SIDE_UNDER]: { gridTemplateColumns: 'minmax(0, 1fr)' } },
});

export const slots = style({
  display: 'grid',
  gridTemplateColumns: FOUR,
  gap: theme.space[3],
  '@media': { [TWO_A_ROW]: { gridTemplateColumns: TWO } },
});

/** The arcane and exilus slots, set off by a rule; under the others, in their columns, on a phone. */
export const side = style({
  display: 'grid',
  alignContent: 'start',
  width: SLOT_WIDTH,
  gap: theme.space[3],
  paddingLeft: theme.space[6],
  borderLeft: `1px solid ${theme.color.line.default}`,
  '@media': {
    [SIDE_UNDER]: {
      width: 'auto',
      gridTemplateColumns: FOUR,
      paddingLeft: 0,
      borderLeft: 0,
    },
    [TWO_A_ROW]: { gridTemplateColumns: TWO },
  },
});
