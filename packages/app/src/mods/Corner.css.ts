import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing, TOUCH } from '@/ui/Control.css';

/**
 * Where a corner button sits: its slot's top right corner, whatever its card does. Over its own
 * card, opened or not, and under a neighbour's opened card (CardFrame's 11, ABA-322). A slot's
 * polarizer, a kept riven's bin (ABA-493).
 */
export const corner = style({
  position: 'absolute',
  top: 0,
  right: 0,
  zIndex: 3,
  selectors: { '*:hover > &, *:has([data-focus-visible]) > &': { zIndex: 12 } },
});

/** A round button on the corner, over the slot's edge. */
export const cornerButton = style([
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
