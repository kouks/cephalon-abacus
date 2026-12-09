import { style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const table = style({
  width: '100%',
  borderCollapse: 'collapse',
  fontVariantNumeric: 'tabular-nums',
});

export const caption = style({
  textAlign: 'left',
  paddingBottom: theme.space[2],
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
});

const edge = { padding: `${theme.space[2]} ${theme.space[3]}` };

export const corner = style({ ...edge, borderBottom: `1px solid ${theme.color.line.strong}` });

export const head = style([corner, { textAlign: 'right', color: theme.color.text.primary }]);

export const metric = style({
  ...edge,
  textAlign: 'left',
  fontWeight: theme.weight.regular,
  color: theme.color.text.secondary,
  borderBottom: `1px solid ${theme.color.line.subtle}`,
});

export const cell = style([metric, { textAlign: 'right', color: theme.color.text.primary }]);

/** Its sign says which way, its colour whether that helps. */
export const change = styleVariants(
  {
    better: { color: theme.color.feedback.success },
    worse: { color: theme.color.feedback.danger },
    same: { color: theme.color.text.muted },
  },
  (variant) => [{ display: 'block', fontSize: theme.size.sm }, variant],
);
