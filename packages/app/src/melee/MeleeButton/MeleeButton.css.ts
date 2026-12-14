import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { box, TOUCH } from '@/ui/Control.css';

/** A Select's box, as tall as its two lines: the second may wrap. */
export const button = style([
  box,
  {
    gap: theme.space[2],
    width: '100%',
    height: 'auto',
    minHeight: theme.control.md,
    padding: `${theme.space[2]} ${theme.space[2]} ${theme.space[2]} ${theme.space[3]}`,
    font: 'inherit',
    textAlign: 'left',
    cursor: 'pointer',
    '@media': { [TOUCH]: { height: 'auto' } },
  },
]);

export const lines = style({ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 });

export const title = style({ fontWeight: theme.weight.medium });

export const detail = style({ color: theme.color.text.secondary, fontSize: theme.size.md });

export const chevron = style({ display: 'flex', flex: 'none', color: theme.color.text.secondary });
