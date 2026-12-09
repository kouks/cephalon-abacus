import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const tiers = style({ margin: 0, padding: 0, listStyle: 'none' });

export const tier = style({
  display: 'grid',
  gridTemplateColumns: '2rem minmax(0, 1fr)',
  alignItems: 'baseline',
  gap: theme.space[3],
  paddingBlock: theme.space[2],
  borderTop: `1px solid ${theme.color.line.subtle}`,
});

export const numeral = style({
  color: theme.color.text.secondary,
  fontWeight: theme.weight.semibold,
});

export const body = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: theme.space[1],
  margin: 0,
});

export const form = style({ color: theme.color.text.primary });

export const does = style({ margin: 0, color: theme.color.text.muted, fontSize: theme.size.sm });
