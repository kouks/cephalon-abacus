import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const title = style({
  margin: 0,
  fontFamily: theme.font.display,
  fontSize: theme.size.xl,
  fontWeight: theme.weight.semibold,
  lineHeight: theme.leading.snug,
});

export const text = style({
  margin: `${theme.space[2]} 0 0`,
  color: theme.color.text.secondary,
});

export const length = style({
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[3],
  margin: `${theme.space[5]} 0 0`,
  color: theme.color.text.secondary,
  fontSize: theme.size.md,
  fontVariantNumeric: 'tabular-nums',
});

export const note = style({ color: theme.color.text.muted, fontSize: theme.size.md });

/** On a line together, under the note on a phone. */
export const answers = style({ display: 'flex', gap: theme.space[2] });
