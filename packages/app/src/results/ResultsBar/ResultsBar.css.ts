import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { ruled } from '@/ui/Band.css';

import { ground } from '../HeadlineMetric/HeadlineMetric.css';

/** The metrics, a cell each, then the notices' cell, a rule between each, wrapping as they must. */
export const bar = style([ruled, { display: 'flex', flexWrap: 'wrap' }]);

/** As many metrics a row as fit, each wide enough for a DPS in the millions and its strip. */
export const metrics = style([
  ruled,
  {
    flex: '1 1 40rem',
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(10rem, 1fr))',
    margin: 0,
  },
]);

// DPS, the number most read, on the raised ground, which its bead's ring is cut from too.
globalStyle(`${metrics} > :first-child`, {
  vars: { [ground]: theme.color.surface.raised },
  background: theme.color.surface.raised,
});

// Two a row on a phone, where the third has the row it is alone on: "6 of 18 killed" fits one line.
globalStyle(`${metrics} > :last-child`, {
  '@media': { '(max-width: 32rem)': { gridColumn: '1 / -1' } },
});

export const notices = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.space[2],
  padding: `${theme.space[4]} ${theme.space[5]}`,
});
