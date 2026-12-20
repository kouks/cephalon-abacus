import { style } from '@vanilla-extract/css';

import { MOTION } from '@/ui/Control.css';

import { CAN_HOVER, collapsible, EASE, IN_OPEN } from './CardFrame.css';

/** What only the whole card shows, its set and description: folded away while collapsed. */
export const more = style({
  display: 'grid',
  gridTemplateRows: '1fr',
  selectors: { '[data-dragged] &': { transition: 'none' } },
  '@media': {
    [MOTION]: { transition: `grid-template-rows ${EASE}` },
    [CAN_HOVER]: {
      selectors: {
        [`${collapsible} &`]: { gridTemplateRows: '0fr' },
        [IN_OPEN]: { gridTemplateRows: '1fr' },
      },
    },
  },
});

export const moreInner = style({ minHeight: 0, overflow: 'hidden' });

/** A long name keeps to two lines while collapsed. */
export const clamped = style({
  '@media': {
    [CAN_HOVER]: {
      selectors: {
        [`${collapsible} &`]: { maxHeight: '2lh', overflow: 'hidden' },
        [IN_OPEN]: { maxHeight: 'none' },
      },
    },
  },
});
