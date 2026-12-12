import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

/** The name as text, dotted underneath as a word with a note. */
export const name = style([
  focusRing,
  {
    padding: 0,
    border: 'none',
    background: 'none',
    color: 'inherit',
    font: 'inherit',
    textAlign: 'inherit',
    textDecoration: `underline dotted ${theme.color.text.muted}`,
    textUnderlineOffset: '3px',
    cursor: 'help',
  },
]);

export const list = style({ margin: 0, padding: 0, listStyle: 'none' });
