import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

/**
 * The credits, and the source's link at the far end, under them where they don't fit a line: far
 * enough under for each link a 24px target's room (WCAG 2.5.8).
 */
export const footer = style({
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'space-between',
  gap: `${theme.space[2]} ${theme.space[4]}`,
  padding: `${theme.space[3]} ${theme.space[4]}`,
  borderTop: `1px solid ${theme.color.line.subtle}`,
});

export const credits = style({ margin: 0, color: theme.color.text.muted, fontSize: theme.size.sm });

export const link = style([
  focusRing,
  { color: theme.color.text.secondary, textUnderlineOffset: '3px', borderRadius: theme.radius.sm },
]);

export const links = style([credits, { display: 'flex', flexWrap: 'wrap', gap: theme.space[4] }]);

/** A button that reads as the link beside it. */
export const button = style([
  link,
  {
    padding: 0,
    border: 0,
    background: 'none',
    font: 'inherit',
    textDecoration: 'underline',
    cursor: 'pointer',
  },
]);
