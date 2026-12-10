import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The weapon beside its mods, under them on a narrow screen, and the picker across under both. */
export const section = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'start',
  gap: theme.space[4],
});

export const weapon = style({
  flex: '0 1 22rem',
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[3],
});

/** Wide enough for five slots of 152px, with what goes under them; under the weapon below that. */
export const mods = style({
  flex: '1 1 56rem',
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[6],
});

export const picker = style({ flex: '1 1 100%', minWidth: 0 });

export const capacity = style({ flex: '1 1 100%', minWidth: 0 });
