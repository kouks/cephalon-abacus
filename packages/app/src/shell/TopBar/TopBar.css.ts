import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

export const bar = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: `${theme.space[2]} ${theme.space[4]}`,
  padding: `${theme.space[2]} ${theme.space[4]}`,
  borderBottom: `1px solid ${theme.color.line.subtle}`,
  background: theme.color.surface.panel,
});

export const name = style({
  margin: 0,
  fontSize: theme.size.base,
  color: theme.color.text.primary,
  fontWeight: theme.weight.bold,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});

/** The name leads back to the landing page, the builds kept. */
export const home = style([
  focusRing,
  {
    display: 'flex',
    alignItems: 'center',
    gap: theme.space[2],
    color: 'inherit',
    textDecoration: 'none',
    borderRadius: theme.radius.sm,
  },
]);

/** The tabs take the room between the name and the actions, and wrap under them on a phone. */
export const tabs = style({ flex: '1 1 20rem', minWidth: 0 });

export const end = style({ display: 'flex', alignItems: 'center', gap: theme.space[2] });

export const version = style({ color: theme.color.text.muted, fontSize: theme.size.sm });
