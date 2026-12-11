import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The rows of the stack, a rule under each. */
export const view = style({ display: 'flex', flexDirection: 'column' });

globalStyle(`${view} > *`, {
  paddingBlock: theme.space[2],
  borderBottom: `1px solid ${theme.color.line.default}`,
});

globalStyle(`${view} > *:last-child`, { borderBottom: 'none' });

export const title = style({ display: 'flex', flexDirection: 'column', gap: theme.space[1] });

/** The graphs to turn on, as wide as the plot and its value column. */
export const toggles = style({
  display: 'grid',
  gridTemplateColumns: '10rem minmax(0, 1fr)',
  alignItems: 'center',
  '@media': { 'screen and (max-width: 40rem)': { gridTemplateColumns: '5.5rem minmax(0, 1fr)' } },
});

export const list = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.space[2],
});

export const end = style({ marginInlineStart: 'auto' });

export const note = style({ margin: 0, color: theme.color.text.muted, fontSize: theme.size.sm });

export const tables = style({ display: 'flex', flexDirection: 'column', gap: theme.space[1] });

/** What the window dealt: its title, its words and the split, over its table. */
export const dealt = style({ display: 'flex', flexDirection: 'column', gap: theme.space[2] });

export const dealtHead = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: `${theme.space[2]} ${theme.space[3]}`,
});

export const words = style({ color: theme.color.text.muted, fontSize: theme.size.sm });
