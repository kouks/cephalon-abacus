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

/** Where the tabs take a row of their own: wider, they share the bar's; on a phone, they wrap. */
const OWN_ROW = 'screen and (min-width: 40.01rem) and (max-width: 95rem)';

/**
 * The tabs take the room between the name and the actions, or a row of their own under both, so the
 * bar is two rows at most (ABA-616), and wrap under the name on a phone.
 */
export const tabs = style({
  flex: '1 1 20rem',
  minWidth: 0,
  '@media': { [OWN_ROW]: { order: 1, flexBasis: '100%' } },
});

export const end = style({
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[2],
  '@media': { [OWN_ROW]: { marginInlineStart: 'auto' } },
});

export const version = style({ color: theme.color.text.muted, fontSize: theme.size.sm });
