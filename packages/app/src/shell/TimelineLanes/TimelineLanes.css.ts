import { style } from '@vanilla-extract/css';

import { frame } from '@/graphs/PlotFrame/PlotFrame.css';
import { theme } from '@/theme/Theme.css';

/** A group's name in the label column, how to read it over the plot. */
export const head = style([frame, { alignItems: 'baseline', paddingTop: theme.space[2] }]);

/** A Select under the name, as wide as the column leaves it. */
export const title = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  minWidth: 0,
  paddingInlineEnd: theme.space[3],
});

/** Clear of the first lane under it. */
export const pin = style({ marginBlockEnd: theme.space[2] });

export const words = style({
  gridColumn: '2 / -1',
  margin: 0,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
});
