import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing, TOUCH } from '@/ui/Control.css';
import { popover as panel } from '@/ui/Popover/Popover.css';

export const popover = style([panel, { maxWidth: 'none' }]);

export const dialog = style({ padding: theme.space[1], outline: 'none' });

export const row = style({ display: 'flex', gap: '2px' });

/** The slot's polarity now has a lighter fill, primary colour and an edge, as a segment does. */
export const option = style([
  focusRing,
  {
    display: 'grid',
    placeItems: 'center',
    width: theme.control.sm,
    height: theme.control.sm,
    padding: 0,
    border: 0,
    borderRadius: theme.radius.sm,
    background: 'transparent',
    color: theme.color.text.muted,
    fontSize: theme.size.lg,
    cursor: 'pointer',
    selectors: {
      '&[data-hovered]': { color: theme.color.text.primary },
      '&[data-selected]': {
        background: theme.color.surface.selected,
        boxShadow: `inset 0 0 0 1px ${theme.color.line.control}`,
        color: theme.color.text.primary,
      },
    },
    '@media': { [TOUCH]: { width: theme.control.lg, height: theme.control.lg } },
  },
]);
