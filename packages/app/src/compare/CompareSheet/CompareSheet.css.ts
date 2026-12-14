import { createVar, style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The sheet's least width: the rail's, and so much a build, past which it scrolls sideways. */
export const leastWidth = createVar();

/** A build's colour, or a source's, for the marks that stand for it. */
export const paint = createVar();

export const panel = style({
  overflow: 'hidden',
  border: `1px solid ${theme.color.line.default}`,
  borderRadius: theme.radius.lg,
  background: theme.color.surface.panel,
});

/** Its own box scrolls sideways, not the page. */
export const scroll = style({ overflowX: 'auto' });

export const table = style({
  width: '100%',
  minWidth: leastWidth,
  tableLayout: 'fixed',
  borderCollapse: 'separate',
  borderSpacing: 0,
  fontVariantNumeric: 'tabular-nums',
});

export const rail = style({ width: '14%' });

const rule = `1px solid ${theme.color.line.default}`;

/** A cell of the rail down the left, on the raised ground. */
const railCell = {
  textAlign: 'left',
  fontWeight: theme.weight.regular,
  background: theme.color.surface.raised,
} as const;

/** A result's name: small muted capitals, in the middle of its row. */
export const resultName = style({
  ...railCell,
  padding: `0 ${theme.space[5]}`,
  borderTop: rule,
  verticalAlign: 'middle',
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.semibold,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});

export const resultValue = style({
  padding: `${theme.space[3]} ${theme.space[5]}`,
  borderTop: rule,
  borderLeft: rule,
  textAlign: 'left',
  verticalAlign: 'top',
  color: theme.color.text.primary,
});

export const big = style({
  fontSize: theme.size.xl,
  fontWeight: theme.weight.bold,
  lineHeight: theme.leading.snug,
});

const beside = style({ marginInlineStart: theme.space[2], fontSize: theme.size.md });

export const change = styleVariants({
  better: [beside, { color: theme.color.feedback.success }],
  worse: [beside, { color: theme.color.feedback.danger }],
  same: [beside, { color: theme.color.text.secondary }],
});

export const note = style({
  display: 'block',
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
});
