import { style } from '@vanilla-extract/css';

import { frame } from '@/graphs/PlotFrame/PlotFrame.css';
import { theme } from '@/theme/Theme.css';

/** A group's name in the label column, how to read it over the plot. */
export const head = style([frame, { alignItems: 'baseline', paddingTop: theme.space[2] }]);

export const words = style({
  gridColumn: '2 / -1',
  margin: 0,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
});
