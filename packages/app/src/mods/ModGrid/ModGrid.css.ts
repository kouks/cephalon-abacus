import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

const FOUR = 'repeat(4, minmax(0, 1fr))';
const TWO = 'repeat(2, minmax(0, 1fr))';

/** The slots fill the width, the side column one slot wide: five slots, the gaps and the rule. */
export const grid = style({
  containerType: 'inline-size',
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) auto',
  gap: `${theme.space[4]} ${theme.space[6]}`,
  '@media': { '(max-width: 960px)': { gridTemplateColumns: 'minmax(0, 1fr)' } },
});

export const slots = style({
  display: 'grid',
  gridTemplateColumns: FOUR,
  gap: theme.space[3],
  '@media': { '(max-width: 720px)': { gridTemplateColumns: TWO } },
});

/** The arcane and exilus slots, set off by a rule; under the others, in their columns, on a phone. */
export const side = style({
  display: 'grid',
  alignContent: 'start',
  width: `calc((100cqw - 3 * ${theme.space[3]} - 2 * ${theme.space[6]} - 1px) / 5)`,
  gap: theme.space[3],
  paddingLeft: theme.space[6],
  borderLeft: `1px solid ${theme.color.line.default}`,
  '@media': {
    '(max-width: 960px)': {
      width: 'auto',
      gridTemplateColumns: FOUR,
      paddingLeft: 0,
      borderLeft: 0,
    },
    '(max-width: 720px)': { gridTemplateColumns: TWO },
  },
});

/** The capacity meter, and the problems button beside it. */
export const foot = style({
  gridColumn: '1 / -1',
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-end',
  gap: theme.space[4],
});

export const problems = style({
  margin: 0,
  paddingLeft: theme.space[4],
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
});

export const meter = style({
  flex: '1 1 320px',
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[2],
  maxWidth: '640px',
});

export const meterHead = style({
  display: 'flex',
  alignItems: 'baseline',
  gap: theme.space[3],
  color: theme.color.text.secondary,
});

export const value = style({ color: theme.color.text.primary, fontVariantNumeric: 'tabular-nums' });

export const over = style([value, { color: theme.color.feedback.danger }]);

export const forma = style({ marginLeft: 'auto', color: theme.color.text.muted });

export const track = style({
  height: theme.space[1],
  borderRadius: theme.radius.sm,
  background: theme.color.surface.raised,
  overflow: 'hidden',
});

export const fill = style({
  display: 'block',
  height: '100%',
  background: theme.color.accent.base,
});

export const fillOver = style([fill, { background: theme.color.feedback.danger }]);
