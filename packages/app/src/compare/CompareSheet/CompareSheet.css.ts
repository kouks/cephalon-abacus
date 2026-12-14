import { createVar, style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The sheet's least width: the rail's, and so much a build, past which it scrolls sideways. */
export const leastWidth = createVar();

/** A build's colour, or a source's, for the marks that stand for it. */
export const paint = createVar();

export const panel = style({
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

const cell = {
  padding: `${theme.space[3]} ${theme.space[4]}`,
  borderTop: `1px solid ${theme.color.line.subtle}`,
  textAlign: 'left',
  verticalAlign: 'top',
} as const;

export const corner = style({ ...cell, borderTop: 'none' });

export const cornerParts = style({ display: 'grid', gap: theme.space[3], justifyItems: 'start' });

/** A build's head: a bar of its colour along the top, then its name, label and the radio. */
export const head = style({
  ...cell,
  borderTop: 'none',
  boxShadow: `inset 0 3px 0 ${paint}`,
  fontWeight: theme.weight.regular,
});

export const headParts = style({ display: 'grid', gap: theme.space[1], justifyItems: 'start' });

export const secondary = style({ color: theme.color.text.secondary, fontSize: theme.size.sm });

export const problem = style({ color: theme.color.feedback.danger, fontSize: theme.size.sm });

export const radio = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.space[2],
  minHeight: theme.control.xs,
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
  cursor: 'pointer',
});

export const radioInput = style({ margin: 0, accentColor: theme.color.accent.base });

export const name = style({
  ...cell,
  fontWeight: theme.weight.regular,
  color: theme.color.text.secondary,
});

export const part = style({ paddingInlineStart: theme.space[6], fontSize: theme.size.sm });

export const value = style({ ...cell, color: theme.color.text.primary });

export const big = style({
  display: 'block',
  fontSize: theme.size.xl,
  fontWeight: theme.weight.bold,
  lineHeight: theme.leading.snug,
});

const block = style({ display: 'block' });

export const change = styleVariants({
  better: [block, { color: theme.color.feedback.success }],
  worse: [block, { color: theme.color.feedback.danger }],
  same: [block, { color: theme.color.text.secondary }],
});

export const note = style({
  display: 'block',
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
});

/** A group's heading row: on the raised ground, its fold button, its title in capitals, its note. */
export const groupHead = style({
  height: theme.control.md,
  padding: `0 ${theme.space[2]}`,
  borderTop: `1px solid ${theme.color.line.default}`,
  background: theme.color.surface.raised,
  textAlign: 'left',
});

export const groupParts = style({ display: 'flex', alignItems: 'center', gap: theme.space[3] });

export const groupTitle = style({ margin: 0, fontSize: 'inherit' });

export const caps = style({
  textTransform: 'uppercase',
  letterSpacing: theme.tracking.caps,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.semibold,
});

export const swatch = style({
  display: 'inline-block',
  width: theme.space[2],
  height: theme.space[2],
  marginInlineEnd: theme.space[2],
  borderRadius: theme.radius.sm,
  background: paint,
});

const stripes = `repeating-linear-gradient(135deg, ${paint} 0 2px, transparent 2px 5px)`;

export const hatched = style({ background: stripes });

export const track = style({ display: 'block', height: '6px', marginTop: theme.space[1] });

export const bar = style({
  display: 'block',
  height: '100%',
  borderRadius: theme.radius.sm,
  background: paint,
});
