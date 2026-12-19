import { style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const mark = style({ display: 'block', flex: 'none', width: '12px', height: '12px' });

/** Text greys, the brighter the sooner it is taken: a role has no colour of its own. */
export const roles = styleVariants({
  eximus: { fill: theme.color.text.primary },
  heavy: { fill: theme.color.text.secondary },
  fodder: { fill: theme.color.text.muted },
});
