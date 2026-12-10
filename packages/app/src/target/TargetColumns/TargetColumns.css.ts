import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The kinds of target as one control: a border around them all, a rule between each (ScenarioOption). */
export const kinds = style({
  display: 'flex',
  flexDirection: 'column',
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.md,
  background: theme.color.surface.raised,
});
