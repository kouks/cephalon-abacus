import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The target as the title line, the run's toolbar under it, then the results. */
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

export const target = style([part, { flex: '1 1 100%' }]);

export const run = style([part, { flex: '1 1 100%' }]);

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
