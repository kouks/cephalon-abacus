import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/**
 * A row of the fight conditions' band: the form's switch, then a column for each tier, a rule
 * between each; the tiers go under the switch where the band's parts go two a row, and wrap as the
 * width allows.
 */
export const picker = style({
  display: 'grid',
  gridTemplateColumns: '15rem minmax(0, 1fr)',
  borderTop: `1px solid ${theme.color.line.default}`,
  '@media': { 'screen and (max-width: 75rem)': { gridTemplateColumns: 'minmax(0, 1fr)' } },
});

export const tiers = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(11rem, 1fr))',
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

export const cell = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  gap: theme.space[2],
  minWidth: 0,
  padding: `${theme.space[4]} ${theme.space[5]}`,
});

export const form = style({ color: theme.color.text.primary });

export const does = style({ margin: 0, color: theme.color.text.muted, fontSize: theme.size.sm });
