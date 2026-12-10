import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** A section's head that folds it: its chevron button, its title, and what it sums up to folded. */
export const head = style({ display: 'flex', alignItems: 'center', gap: theme.space[2] });

export const heading = style({
  margin: 0,
  fontFamily: theme.font.display,
  fontSize: theme.size.lg,
  fontWeight: theme.weight.semibold,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});

export const summary = style({ color: theme.color.text.secondary });
