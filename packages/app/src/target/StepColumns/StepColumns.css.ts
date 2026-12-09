import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const steps = style({ display: 'flex', flexDirection: 'column', gap: theme.space[3] });

export const picks = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.space[2],
  minHeight: '1lh',
  margin: 0,
  padding: 0,
  listStyle: 'none',
  color: theme.color.text.secondary,
  fontSize: theme.size.md,
});

/** "Grineer › Lancer": each pick after the first follows a chevron. */
export const pick = style({
  selectors: {
    '& + &::before': { content: '"›"', marginRight: theme.space[2], color: theme.color.text.muted },
  },
});

/** Side by side while they fit, stacked on a phone. */
export const columns = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(14rem, 1fr))',
  alignItems: 'start',
  gap: theme.space[4],
});

export const column = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[2],
  minWidth: 0,
});

export const title = style({
  margin: 0,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.semibold,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});
