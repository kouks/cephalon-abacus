import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { subhead } from '@/ui/Band.css';
import { TOUCH } from '@/ui/Control.css';

const PHONE = 'screen and (max-width: 40rem)';

const FLUSH = {
  display: 'grid',
  alignItems: 'center',
  gap: `${theme.space[1]} ${theme.space[3]}`,
  padding: `${theme.space[3]} ${theme.space[5]}`,
  borderBottom: `1px solid ${theme.color.line.default}`,
} as const;

/** Flush, a rule under it, as wide as what holds it. */
export const row = style({ ...FLUSH, gridTemplateColumns: 'minmax(0, 1fr) auto' });

/**
 * With the stats it reads between its name and its control, as wide on every such row so their
 * fields line up, with a control or none; under its name on a phone.
 */
export const withFields = style({
  ...FLUSH,
  gridTemplateColumns: 'minmax(0, 1fr) 16rem 9.25rem',
  gridTemplateAreas: '"title fields control"',
  '@media': {
    [PHONE]: {
      gridTemplateColumns: 'minmax(0, 1fr) auto',
      gridTemplateAreas: '"title control" "fields fields"',
    },
  },
});

export const title = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: `0 ${theme.space[2]}`,
  selectors: { [`${withFields} > &`]: { gridArea: 'title' } },
});

export const name = style({ color: theme.color.text.primary, fontWeight: theme.weight.semibold });

export const trigger = style({ color: theme.color.text.secondary });

export const fields = style({
  gridArea: 'fields',
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  alignItems: 'start',
  gap: `${theme.space[1]} ${theme.space[2]}`,
});

export const fieldsHead = style([subhead, { gridColumn: '1 / -1' }]);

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
  selectors: { [`${withFields} > &`]: { gridArea: 'control' } },
});

export const note = style({ color: theme.color.text.muted, fontSize: theme.size.sm });

/** On a line of its own under the name. */
export const playerNote = style({
  flexBasis: '100%',
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[1],
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
});

export const warningIcon = style({ display: 'flex', color: theme.color.feedback.warning });
