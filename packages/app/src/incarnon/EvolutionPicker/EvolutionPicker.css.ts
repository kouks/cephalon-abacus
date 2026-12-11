import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The weapon band's foot, under the mod picker. */
export const picker = style({ borderTop: `1px solid ${theme.color.line.default}` });

/** As the mod picker's head: its chevron as far in as the band's other fold buttons. */
export const head = style({
  padding: `${theme.space[3]} ${theme.space[5]} ${theme.space[2]} ${theme.space[3]}`,
});

/** A column for each tier, a rule between each, wrapping as the width allows. */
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
  padding: `${theme.space[2]} ${theme.space[5]} ${theme.space[4]}`,
});

export const form = style({ color: theme.color.text.primary });

export const does = style({ margin: 0, color: theme.color.text.muted, fontSize: theme.size.sm });
