import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

export const footer = style({
  padding: `${theme.space[3]} ${theme.space[4]}`,
  borderTop: `1px solid ${theme.color.line.subtle}`,
});

export const credits = style({ margin: 0, color: theme.color.text.muted, fontSize: theme.size.sm });

export const link = style([
  focusRing,
  { color: theme.color.text.secondary, textUnderlineOffset: '3px', borderRadius: theme.radius.sm },
]);
