import { styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { button } from '../Button/Button.css';

const selected = {
  selectors: {
    '&[data-selected]': {
      borderColor: theme.color.accent.base,
      background: theme.color.accent.wash,
      color: theme.color.accent.onWash,
    },
    '&[data-selected][data-hovered]': { background: theme.color.accent.wash },
  },
};

/** A secondary button that, while on, takes the accent: Steel Path, or a small one in a row of them. */
export const toggle = styleVariants({ xs: 'xs', md: 'md' } as const, (size) => [
  button({ variant: 'secondary', size }),
  selected,
]);
