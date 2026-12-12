import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing, TOUCH } from '@/ui/Control.css';

/** The title line, and the enemy's stats beside it. */
export const summary = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: `${theme.space[2]} ${theme.space[10]}`,
});

/** The enemy and how the build fights it, on one title line: centred, as the checkbox's box has no baseline. */
export const text = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  columnGap: theme.space[4],
  minWidth: 0,
});

export const target = style({
  margin: 0,
  color: theme.color.text.primary,
  fontFamily: theme.font.display,
  fontSize: theme.size.lg,
  fontWeight: theme.weight.semibold,
});

export const effort = style({ color: theme.color.text.muted, fontSize: theme.size.md });

export const stats = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: `${theme.space[1]} ${theme.space[8]}`,
  margin: 0,
});

export const stat = style({ display: 'flex', flexDirection: 'column', gap: '2px' });

export const label = style({
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});

export const value = style({
  margin: 0,
  color: theme.color.text.secondary,
  lineHeight: theme.leading.snug,
  fontVariantNumeric: 'tabular-nums',
});

/** What the rest come to, as the headline numbers are. */
export const effective = style([
  value,
  { color: theme.color.text.primary, fontWeight: theme.weight.semibold },
]);

/** The enemy's name as a quiet button, its chevron saying it opens a choice, as a select's does. */
export const change = style([
  focusRing,
  {
    display: 'inline-flex',
    alignItems: 'center',
    gap: theme.space[1],
    margin: `0 calc(-1 * ${theme.space[2]})`,
    padding: `${theme.space[1]} ${theme.space[2]}`,
    border: 0,
    borderRadius: theme.radius.md,
    background: 'none',
    color: 'inherit',
    font: 'inherit',
    cursor: 'pointer',
    selectors: { '&[data-hovered]': { background: theme.color.surface.hover } },
    '@media': { [TOUCH]: { minHeight: theme.control.lg } },
  },
]);
