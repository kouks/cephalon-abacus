import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

const NARROW = 'screen and (max-width: 60rem)';

/** Time to kill, damage and uptime side by side, stacked on a narrow screen. */
export const columns = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gap: theme.space[6],
  '@media': { [NARROW]: { gridTemplateColumns: 'minmax(0, 1fr)' } },
});

export const column = style({ display: 'flex', flexDirection: 'column', gap: theme.space[2] });

export const title = style({
  margin: 0,
  fontSize: theme.size.md,
  fontWeight: theme.weight.semibold,
  selectors: { '* + &': { marginBlockStart: theme.space[3] } },
});

export const note = style({
  margin: 0,
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
});

export const numbers = style({
  display: 'flex',
  justifyContent: 'space-between',
  gap: theme.space[3],
  margin: 0,
  paddingBlockStart: theme.space[2],
  borderTop: `1px solid ${theme.color.line.subtle}`,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
});

export const number = style({ display: 'flex', gap: theme.space[1] });

export const value = style({
  margin: 0,
  color: theme.color.text.primary,
  fontVariantNumeric: 'tabular-nums',
  textAlign: 'end',
});

export const uptime = style({
  display: 'flex',
  flexDirection: 'column',
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** Its name, a bar as long as its share of the fight, the share, and its stacks while up. */
export const up = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) 5rem 3.5rem 4.5rem',
  alignItems: 'center',
  gap: theme.space[2],
  padding: `${theme.space[1]} 0`,
  borderTop: `1px solid ${theme.color.line.subtle}`,
});

export const name = style({
  overflow: 'hidden',
  color: theme.color.text.secondary,
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const track = style({
  height: theme.space[2],
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.sm,
  overflow: 'hidden',
});

export const fill = style({
  display: 'block',
  height: '100%',
  background: theme.color.accent.base,
});

export const stacks = style({
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  textAlign: 'end',
  fontVariantNumeric: 'tabular-nums',
});

/** Runs for an older scenario, kept until the new ones come, tagged as the results are. */
export const stale = style({
  position: 'relative',
  '::after': {
    content: '"Updating"',
    position: 'absolute',
    top: `calc(-1 * ${theme.space[2]})`,
    insetInlineEnd: 0,
    padding: `0 ${theme.space[2]}`,
    borderRadius: theme.radius.sm,
    background: theme.color.surface.raised,
    color: theme.color.text.secondary,
    fontSize: theme.size.sm,
  },
});
