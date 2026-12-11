import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

const CELL = {
  height: '2.25rem',
  padding: `0 ${theme.space[3]}`,
  borderBottom: `1px solid ${theme.color.line.subtle}`,
  textAlign: 'left',
  whiteSpace: 'nowrap',
} as const;

export const head = style({
  ...CELL,
  height: '2rem',
  borderBottomColor: theme.color.line.strong,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.medium,
  selectors: { '&:first-child, &:last-child': { textAlign: 'right' } },
});

export const time = style({ ...CELL, width: '5rem', textAlign: 'right' });

export const name = style({ ...CELL, fontWeight: theme.weight.regular });

/** A pellet sits in under its shot. */
export const label = style({
  display: 'flex',
  alignItems: 'center',
  selectors: {
    'tr[data-depth="1"] &': {
      paddingInlineStart: theme.space[8],
      color: theme.color.text.secondary,
    },
  },
});

export const cell = style({ ...CELL, color: theme.color.text.secondary });

export const value = style({ ...CELL, textAlign: 'right' });

export const what = style({ display: 'flex', alignItems: 'center', gap: theme.space[2] });

export const tiers = style({ display: 'flex', gap: '2px' });

export const tier = style({ width: '0.5rem', height: '0.75rem', borderRadius: '1px' });

/** A status's change, each on a line of its own. */
export const stack = style({ display: 'block' });

export const empty = style({ ...CELL, color: theme.color.text.muted });

const TOTAL = {
  borderBottom: 0,
  borderTop: `1px solid ${theme.color.line.strong}`,
  fontWeight: theme.weight.semibold,
} as const;

export const total = style({ ...CELL, ...TOTAL });

export const totalValue = style({ ...CELL, ...TOTAL, textAlign: 'right' });
