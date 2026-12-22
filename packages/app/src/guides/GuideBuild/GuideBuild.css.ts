import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

export const card = style([
  focusRing,
  {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: `${theme.space[4]} ${theme.space[8]}`,
    boxSizing: 'border-box',
    marginTop: theme.space[6],
    padding: theme.space[5],
    border: `1px solid ${theme.color.line.strong}`,
    borderRadius: theme.radius.lg,
    background: theme.color.surface.panel,
    color: theme.color.text.primary,
    fontSize: theme.size.base,
    lineHeight: theme.leading.normal,
    textDecoration: 'none',
    selectors: {
      '&:hover': { color: theme.color.text.primary, borderColor: theme.color.line.control },
    },
  },
]);

export const what = style({ display: 'flex', flexDirection: 'column', gap: '2px' });

export const name = style({
  fontFamily: theme.font.display,
  fontSize: theme.size.lg,
  fontWeight: theme.weight.semibold,
  lineHeight: 1.3,
});

export const target = style({ color: theme.color.text.secondary, fontSize: theme.size.md });

export const metrics = style({ display: 'flex', gap: theme.space[8] });

export const metric = style({ display: 'flex', flexDirection: 'column', gap: '2px' });

export const label = style({
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.semibold,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});

export const value = style({
  fontFamily: theme.font.display,
  fontSize: theme.size.xl,
  fontWeight: theme.weight.semibold,
  lineHeight: theme.leading.snug,
});

/** Hovered or focused, the call takes the accent. */
export const call = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  fontWeight: theme.weight.semibold,
  selectors: {
    [`${card}:hover &, ${card}:focus-visible &, ${card}[data-focus-visible] &`]: {
      color: theme.color.accent.base,
    },
  },
});
