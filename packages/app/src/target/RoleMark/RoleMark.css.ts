import { style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const mark = style({ display: 'block', flex: 'none', width: '12px', height: '12px' });

/** Text greys, the brighter the sooner it is taken: a role has no colour of its own. */
export const roles = styleVariants({
  eximus: { color: theme.color.text.primary, fill: 'currentColor' },
  heavy: { color: theme.color.text.secondary, fill: 'currentColor' },
  fodder: { color: theme.color.text.muted, fill: 'currentColor' },
});

export const hollow = style({ fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 });
