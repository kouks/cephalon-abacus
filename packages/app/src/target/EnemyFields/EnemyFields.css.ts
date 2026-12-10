import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const fields = style({ display: 'flex', flexDirection: 'column', gap: theme.space[3] });

export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[2],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** A modifier's name, what it does under it, and the button that removes it. */
export const modifier = style({ display: 'flex', alignItems: 'center', gap: theme.space[2] });

export const text = style({ display: 'flex', flex: 1, flexDirection: 'column', minWidth: 0 });

export const note = style({ color: theme.color.text.secondary, fontSize: theme.size.sm });

/** A status's Stepper, and the button that takes it off level with its box. */
export const status = style({ display: 'flex', alignItems: 'end', gap: theme.space[2] });
