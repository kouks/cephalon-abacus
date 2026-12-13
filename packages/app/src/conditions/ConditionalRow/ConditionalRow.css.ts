import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { TOUCH } from '@/ui/Control.css';

/** Flush, a rule under it, as wide as what holds it. */
export const row = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) auto',
  alignItems: 'center',
  gap: `${theme.space[1]} ${theme.space[3]}`,
  padding: `${theme.space[3]} ${theme.space[5]}`,
  borderBottom: `1px solid ${theme.color.line.default}`,
});

export const title = style({ display: 'flex', flexWrap: 'wrap', gap: `0 ${theme.space[2]}` });

export const name = style({ color: theme.color.text.primary, fontWeight: theme.weight.semibold });

export const trigger = style({ color: theme.color.text.secondary });

/** As tall as a stepper, whatever it holds, so every row is. */
export const control = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-end',
  justifyContent: 'center',
  gap: '2px',
  minHeight: theme.control.md,
  textAlign: 'right',
  '@media': { [TOUCH]: { minHeight: `calc(${theme.control.lg} + 2px)` } },
});

export const note = style({ color: theme.color.text.muted, fontSize: theme.size.sm });
