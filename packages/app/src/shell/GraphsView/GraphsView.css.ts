import { globalStyle, style } from '@vanilla-extract/css';

import { LABEL } from '@/graphs/PlotFrame/PlotFrame.css';
import { theme } from '@/theme/Theme.css';

/** The rows of the stack, each padded inside, a rule under each from edge to edge of the band. */
export const view = style({ display: 'flex', flexDirection: 'column' });

globalStyle(`${view} > *`, {
  paddingBlock: theme.space[2],
  paddingInline: theme.space[5],
  borderBottom: `1px solid ${theme.color.line.default}`,
});

globalStyle(`${view} > *:last-child`, { borderBottom: 'none' });

/** The graphs to turn on, as wide as the plot and its value column. */
export const toggles = style({
  display: 'grid',
  gridTemplateColumns: `${LABEL} minmax(0, 1fr)`,
  alignItems: 'center',
});

export const list = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.space[2],
});

export const end = style({ marginInlineStart: 'auto' });

export const note = style({ margin: 0, color: theme.color.text.muted, fontSize: theme.size.sm });

/** What the window dealt: its title, its words and the split, over its table. */
export const dealt = style({ display: 'flex', flexDirection: 'column', gap: theme.space[2] });

export const dealtHead = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: `${theme.space[2]} ${theme.space[3]}`,
});

export const words = style({ color: theme.color.text.muted, fontSize: theme.size.sm });
