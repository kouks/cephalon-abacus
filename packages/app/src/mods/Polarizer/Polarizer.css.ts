import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing, TOUCH } from '@/ui/Control.css';
import { popover as panel } from '@/ui/Popover/Popover.css';

/** A round button on the slot's top right corner, over its edge and over an opened card. */
export const trigger = style([
  focusRing,
  {
    position: 'absolute',
    top: `calc(-1 * ${theme.space[2]})`,
    right: `calc(-1 * ${theme.space[2]})`,
    zIndex: 3,
    display: 'grid',
    placeItems: 'center',
    width: '24px',
    height: '24px',
    padding: 0,
    border: `1px solid ${theme.color.line.control}`,
    borderRadius: '50%',
    background: theme.color.surface.raised,
    color: theme.color.text.secondary,
    fontSize: theme.size.sm,
    cursor: 'pointer',
    selectors: { '&[data-hovered], &[data-pressed]': { color: theme.color.text.primary } },
    // A finger's target, around the mark.
    '@media': {
      [TOUCH]: { '::before': { content: '""', position: 'absolute', inset: '-10px' } },
    },
  },
]);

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
