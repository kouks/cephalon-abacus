import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** It scrolls on its own where it is taller than the dialog. */
export const column = style({ flex: 1, minHeight: 0, overflow: 'auto' });

/** Flush with its column's edges, the names taking what the fields leave. */
export const roster = style({
  width: '100%',
  tableLayout: 'fixed',
  borderCollapse: 'collapse',
});

globalStyle(`${roster} :is(th, td)`, {
  height: '56px',
  padding: 0,
  borderBottom: `1px solid ${theme.color.line.strong}`,
  textAlign: 'start',
  fontWeight: theme.weight.regular,
});

globalStyle(`${roster} thead th`, {
  height: '34px',
  borderBottomColor: theme.color.line.strong,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
});

globalStyle(`${roster} tr > :first-child`, {
  paddingInline: `${theme.space[5]} ${theme.space[2]}`,
});
globalStyle(`${roster} thead th:is(:nth-child(2), :nth-child(3))`, { width: '4.75rem' });
globalStyle(`${roster} thead th:last-child`, { width: '3.25rem' });

export const name = style({ display: 'flex', alignItems: 'center', gap: theme.space[2] });

export const clipped = style({
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

/** Under the name, past the mark. */
export const health = style({
  display: 'block',
  paddingInlineStart: theme.space[5],
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontVariantNumeric: 'tabular-nums',
});

/** Beside the effective health: "Estimate", where no source gives the kind's share (ABA-105). */
export const estimate = style({
  marginInlineStart: theme.space[2],
  padding: `0 ${theme.space[1]}`,
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.sm,
});

export const total = style({ display: 'block', fontWeight: theme.weight.semibold });

globalStyle(`${roster} tfoot ${health}`, { paddingInlineStart: 0 });

/** Lined up with the numbers in the fields above. */
export const sum = style({ fontVariantNumeric: 'tabular-nums' });
globalStyle(`${roster} ${sum}`, { paddingInlineStart: theme.space[2] });

export const wrongSum = style([sum, { color: theme.color.feedback.danger }]);

export const under = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[3],
  padding: `${theme.space[3]} ${theme.space[5]}`,
});

// Its search as wide as the column, past a field's usual cap.
globalStyle(`${under} > *`, { maxWidth: 'none' });

export const note = style({ margin: 0, color: theme.color.text.muted, fontSize: theme.size.sm });
