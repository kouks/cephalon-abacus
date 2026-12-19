import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** Clem's column: its stats' card, and the faction it counts as under it. */
export const clem = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[4],
  flex: 1,
  minHeight: 0,
  overflow: 'auto',
  padding: theme.space[5],
});

export const stats = style({
  display: 'flex',
  flexDirection: 'column',
  maxWidth: '560px',
  margin: 0,
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.md,
  background: theme.color.surface.raised,
});

/** A stat's row: its name, its value, and the armor's switch at its end; a rule between each. */
export const stat = style({
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[3],
  minHeight: '36px',
  padding: `${theme.space[1]} ${theme.space[3]}`,
  selectors: { '& + &': { borderTop: `1px solid ${theme.color.line.strong}` } },
});

export const term = style({
  flex: 'none',
  width: '6.5rem',
  color: theme.color.text.secondary,
  fontSize: theme.size.md,
});

export const value = style({ flex: 1, minWidth: 0, margin: 0 });

export const toggle = style({ flex: 'none', margin: 0 });

/** What the target comes to, on the left of the buttons. */
export const summary = style({
  flex: 1,
  margin: 0,
  alignSelf: 'center',
  color: theme.color.text.secondary,
});

/** What stops a battle group from fighting, in the summary's place. */
export const toFix = style([
  summary,
  {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    color: theme.color.feedback.danger,
  },
]);

export const name = style({ color: theme.color.text.primary, fontWeight: theme.weight.semibold });
