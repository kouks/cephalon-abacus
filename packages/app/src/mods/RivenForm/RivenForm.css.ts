import { style } from '@vanilla-extract/css';

import { subhead } from '@/ui/Band.css';
import { theme } from '@/theme/Theme.css';

import { cardWidth } from '../ModCard/ModCard.css';

/** Its card and polarity, then its stats: under the card, where there is no room. */
export const form = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: theme.space[8],
});

export const preview = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[3],
  width: '200px',
  vars: { [cardWidth]: '200px' },
});

export const fields = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  flex: '1 1 320px',
  minWidth: 0,
});

export const stats = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: theme.space[2],
  alignSelf: 'stretch',
  minWidth: 0,
  margin: 0,
  padding: 0,
  border: 0,
});

export const negative = style([stats, { marginTop: theme.space[5] }]);

export const legend = style([subhead, { marginBottom: theme.space[2], padding: 0 }]);

/** A stat's picker, its value and what it rolls, in columns that line up from row to row. */
export const stat = style({
  display: 'grid',
  gridTemplateColumns: '208px auto minmax(0, 1fr)',
  alignItems: 'start',
  gap: theme.space[3],
  alignSelf: 'stretch',
  '@media': { '(max-width: 40rem)': { gridTemplateColumns: 'minmax(0, 1fr) auto' } },
});

const beside = style({
  display: 'flex',
  minWidth: 0,
  height: theme.control.md,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontVariantNumeric: 'tabular-nums',
  '@media': { '(max-width: 40rem)': { gridColumn: '1 / -1', height: 'auto' } },
});

export const rolls = style([
  beside,
  { alignItems: 'center', gap: theme.space[2], whiteSpace: 'nowrap' },
]);

export const track = style({
  position: 'relative',
  flex: 1,
  minWidth: theme.space[8],
  height: '4px',
  borderRadius: '2px',
  background: theme.color.line.strong,
});

/** Where the value sits: its left set from the meter's percentage. */
export const mark = style({
  position: 'absolute',
  top: '-4px',
  width: '2px',
  height: '12px',
  marginLeft: '-1px',
  borderRadius: '1px',
  background: theme.color.text.primary,
});

export const out = style([
  beside,
  {
    flexDirection: 'column',
    justifyContent: 'center',
    color: theme.color.feedback.danger,
    lineHeight: '16px',
    whiteSpace: 'nowrap',
  },
]);

export const outTitle = style({
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  fontWeight: theme.weight.semibold,
});
