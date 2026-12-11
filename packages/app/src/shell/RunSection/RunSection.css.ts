import { createVar, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** How tall the target's line is, with its rule, as the section measures it. */
export const targetHeight = createVar();

/**
 * The target as the title line, the run's toolbar under it, then the results. Past the target's
 * line, the toolbar and the results stick to the top of the page, as what is below reads them
 * (ABA-191); not on a narrow screen, where the results wrap tall.
 */
export const section = style({
  display: 'flex',
  flexWrap: 'wrap',
  border: `1px solid ${theme.color.line.default}`,
  borderRadius: theme.radius.lg,
  background: theme.color.surface.panel,
  '@media': {
    'screen and (min-width: 60rem)': {
      position: 'sticky',
      top: `calc(-1px - ${targetHeight})`,
      // Over the mod cards, which rise over their neighbours, and under dialogs.
      zIndex: 10,
    },
  },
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
