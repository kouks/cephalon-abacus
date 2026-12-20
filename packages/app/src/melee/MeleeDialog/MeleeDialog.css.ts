import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

const PHONE = 'screen and (max-width: 40rem)';

/** The stance and starting combo on raised ground, the swings beside them; one over the other on a phone. */
export const columns = style({
  display: 'grid',
  gridTemplateColumns: '15.5rem minmax(0, 1fr)',
  flex: 1,
  minHeight: 0,
  '@media': { [PHONE]: { gridTemplateColumns: 'minmax(0, 1fr)' } },
});

const column = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[5],
  minWidth: 0,
  padding: `${theme.space[4]} ${theme.space[5]} ${theme.space[5]}`,
});

export const setup = style([
  column,
  { borderRight: `1px solid ${theme.color.line.default}`, background: theme.color.surface.raised },
]);

export const swings = style([column]);

/** A number of a few digits. */
export const start = style({ width: '7rem' });

/**
 * The heavy rule in half the column, as its options are short, and Heavy on Tennokai beside it; under
 * it on a phone, where half is too narrow for "To activate Incarnon".
 */
export const heavy = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: theme.space[4],
  alignItems: 'start',
  '@media': { [PHONE]: { gridTemplateColumns: 'minmax(0, 1fr)' } },
});

/** One muted line across the foot. */
export const foot = style({
  margin: 0,
  padding: `${theme.space[3]} ${theme.space[5]}`,
  borderTop: `1px solid ${theme.color.line.default}`,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
});
