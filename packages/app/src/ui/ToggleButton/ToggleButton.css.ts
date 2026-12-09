import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { button } from '../Button/Button.css';

/** A secondary button that, while on, takes the accent: Steel Path. */
export const toggle = style([
  button({ variant: 'secondary' }),
  {
    selectors: {
      '&[data-selected]': {
        borderColor: theme.color.accent.base,
        background: theme.color.accent.wash,
        color: theme.color.accent.onWash,
      },
      '&[data-selected][data-hovered]': { background: theme.color.accent.wash },
    },
  },
]);
