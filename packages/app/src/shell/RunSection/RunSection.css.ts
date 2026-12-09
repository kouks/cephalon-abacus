import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The target and the run side by side, wrapping on a phone, the results across under them. */
export const section = style({
  display: 'flex',
  flexWrap: 'wrap',
  border: `1px solid ${theme.color.line.default}`,
  borderRadius: theme.radius.lg,
  background: theme.color.surface.panel,
});

const part = style({
  minWidth: 0,
  padding: `${theme.space[3]} ${theme.space[4]}`,
  borderBottom: `1px solid ${theme.color.line.default}`,
});

/** The target needs less room than the run's controls, whose progress then fits on their row. */
export const target = style([part, { flex: '1 1 20rem' }]);

export const run = style([part, { flex: '2 1 36rem' }]);

export const results = style({ flex: '1 1 100%', minWidth: 0, padding: theme.space[4] });

export const problems = style({ margin: 0, paddingInlineStart: theme.space[5] });

/**
 * Results for an older scenario, kept until the new ones come: an "Updating" tag in the corner, the
 * numbers left at full contrast, which dimming them would break.
 */
export const stale = style({
  position: 'relative',
  '::after': {
    content: '"Updating"',
    position: 'absolute',
    top: theme.space[2],
    insetInlineEnd: theme.space[3],
    padding: `0 ${theme.space[2]}`,
    borderRadius: theme.radius.sm,
    background: theme.color.surface.raised,
    color: theme.color.text.secondary,
    fontSize: theme.size.sm,
  },
});
