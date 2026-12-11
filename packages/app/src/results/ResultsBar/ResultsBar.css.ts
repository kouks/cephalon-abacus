import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { ruled } from '@/ui/Band.css';

/** The metrics, a cell each, then the notices' cell, a rule between each, wrapping as they must. */
export const bar = style([ruled, { display: 'flex', flexWrap: 'wrap' }]);

/** As many metrics a row as fit, each wide enough for a DPS in the millions and its spread. */
export const metrics = style([
  ruled,
  {
    flex: '1 1 40rem',
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(10rem, 1fr))',
    margin: 0,
  },
]);

// Burst DPS, the number most read, on the raised ground.
globalStyle(`${metrics} > :first-child`, { background: theme.color.surface.raised });

export const notices = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.space[2],
  padding: `${theme.space[4]} ${theme.space[5]}`,
});
