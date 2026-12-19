import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The band's top part, a rule under it over the run picked. */
export const section = style({ borderBottom: `1px solid ${theme.color.line.default}` });

/** Its fold button as far in as the band's others, its title with the parts' edge. */
export const head = style({
  padding: `${theme.space[2]} ${theme.space[5]} ${theme.space[2]} ${theme.space[3]}`,
  borderBottom: `1px solid ${theme.color.line.default}`,
  selectors: { '&:last-child': { borderBottom: 'none' } },
});

/** "200 runs" on one line, however long the words beside it. */
export const title = style({ flex: 'none' });

export const loading = style({ padding: `${theme.space[4]} ${theme.space[5]}` });

/** The runs, then three tables, a rule between each; two a row, then one, as the screen narrows. */
export const parts = style({
  display: 'grid',
  gridTemplateColumns: '8fr 4fr 4fr 6fr',
  '@media': {
    'screen and (max-width: 75rem)': { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
    'screen and (max-width: 40rem)': { gridTemplateColumns: 'minmax(0, 1fr)' },
  },
});

export const foot = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: `0 ${theme.space[4]}`,
});

export const hint = style({ color: theme.color.text.muted, fontSize: theme.size.sm });

export const numbers = style({ display: 'flex', flexDirection: 'column', margin: 0 });

export const number = style({
  display: 'flex',
  justifyContent: 'space-between',
  gap: theme.space[3],
  padding: `${theme.space[1]} 0`,
  borderBottom: `1px solid ${theme.color.line.subtle}`,
  color: theme.color.text.muted,
});

export const value = style({
  margin: 0,
  color: theme.color.text.primary,
  fontVariantNumeric: 'tabular-nums',
});

/** Runs for an older scenario, kept until the new ones come, tagged as the results are. */
export const stale = style({
  position: 'relative',
  '::after': {
    content: '"Updating"',
    position: 'absolute',
    top: theme.space[2],
    insetInlineEnd: theme.space[5],
    padding: `0 ${theme.space[2]}`,
    border: `1px solid ${theme.color.line.strong}`,
    borderRadius: theme.radius.sm,
    background: theme.color.surface.raised,
    color: theme.color.text.secondary,
    fontSize: theme.size.sm,
  },
});

/**
 * Its Out of date, for runs of an older build that wait for Run (ABA-300): only where the toolbar
 * doesn't stick, as there its own tag beside Run is in view (ABA-321).
 */
export const narrowOnly = style({
  '@media': { 'screen and (min-width: 60rem)': { display: 'none' } },
});
