import { createVar, fallbackVar, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { REDUCED_MOTION } from '@/ui/Control.css';

import { cardHeight, cardWidth } from './ModCard/ModCard.css';

/** The lean toward the pointer and where its glare sits, set as it moves (`tilt.ts`). */
export const rotateX = createVar();
export const rotateY = createVar();
export const glareX = createVar();
export const glareY = createVar();
export const glow = createVar();
export const lift = createVar();

/** Collapsed, as the game shows mods in a list: the name, drain, gain and rank. */
export const COLLAPSED_HEIGHT = '8.25rem';

/** A list of cards with no gain to show sets them shorter. */
export const collapsedHeight = createVar();

/** Where an opened card grows from: its middle, or down from its top or up from its foot in a scroll box's first or last row. */
export const openTop = createVar();
export const openShift = createVar();

/** A phone can't hover, so its cards stay whole. */
const CAN_HOVER = '(hover: hover)';
const MOTION = '(prefers-reduced-motion: no-preference)';
const EASE = `${theme.motion.fast} ${theme.motion.ease}`;

/** Holds a card: its column's width, and the depth it leans in. */
export const frame = style({
  display: 'block',
  position: 'relative',
  width: fallbackVar(cardWidth, '152px'),
  height: fallbackVar(cardHeight, 'auto'),
  perspective: '600px',
});

/** In the layout at its collapsed height; whole, over its neighbours, on hover or focus. */
export const collapsible = style([
  frame,
  {
    '@media': {
      [CAN_HOVER]: {
        height: fallbackVar(collapsedHeight, COLLAPSED_HEIGHT),
        containerType: 'inline-size',
        zIndex: 0,
        selectors: {
          '&:hover, [data-focus-visible] &, &:has([data-focus-visible])': { zIndex: 2 },
        },
      },
    },
  },
]);

const OPEN = (target: string) =>
  `${collapsible}:hover ${target}, [data-focus-visible] ${collapsible} ${target}, ${collapsible}:has([data-focus-visible]) ${target}`;

/** The card: it leans toward the pointer with a glare, and grows from its middle when opened. */
export const leaning = style({
  position: 'relative',
  transform: `rotateX(${fallbackVar(rotateX, '0deg')}) rotateY(${fallbackVar(rotateY, '0deg')}) scale(${fallbackVar(lift, '1')})`,
  '::after': {
    content: '""',
    position: 'absolute',
    inset: 0,
    borderRadius: 'inherit',
    pointerEvents: 'none',
    background: `radial-gradient(circle at ${fallbackVar(glareX, '50%')} ${fallbackVar(glareY, '50%')}, ${theme.color.overlay.glare}, transparent 65%)`,
    opacity: fallbackVar(glow, '0'),
  },
  '@media': {
    [MOTION]: { transition: `transform ${EASE}, min-height ${EASE}` },
    // No lean or glare where motion is reduced, whatever the pointer sets.
    [REDUCED_MOTION]: { transform: 'none', selectors: { '&::after': { opacity: 0 } } },
    [CAN_HOVER]: {
      selectors: {
        [`${collapsible} > &`]: {
          position: 'absolute',
          insetInline: 0,
          top: fallbackVar(openTop, '50%'),
          translate: `0 ${fallbackVar(openShift, '-50%')}`,
          height: 'auto',
          minHeight: '100%',
          aspectRatio: 'auto',
        },
        [OPEN('> &')]: {
          minHeight: 'calc(100cqw * 200 / 152)',
          boxShadow: `0 12px 24px ${theme.color.overlay.shadow}`,
        },
      },
    },
  },
});

/** What only the whole card shows, its set and description: folded away while collapsed. */
export const more = style({
  display: 'grid',
  gridTemplateRows: '1fr',
  '@media': {
    [MOTION]: { transition: `grid-template-rows ${EASE}` },
    [CAN_HOVER]: {
      selectors: {
        [`${collapsible} &`]: { gridTemplateRows: '0fr' },
        [OPEN('&')]: { gridTemplateRows: '1fr' },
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
        [OPEN('&')]: { maxHeight: 'none' },
      },
    },
  },
});

/** Above an opened card: a slot's problem badge, a picker's clash. */
export const overCard = style({ zIndex: 3 });
