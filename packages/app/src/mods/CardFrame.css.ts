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

/** Opened, it grows to the game's proportions of its width, from its middle. */
export const OPEN_HEIGHT = 'calc(100cqw * 200 / 152)';

/** Its frame's anchor name, unique to it, which its card is placed on once it opens. */
export const anchor = createVar();

/** A phone can't hover, so its cards stay whole. */
export const CAN_HOVER = '(hover: hover)';
export const MOTION = '(prefers-reduced-motion: no-preference)';
export const EASE = `${theme.motion.fast} ${theme.motion.ease}`;

/** A card being dragged stays collapsed and still, and so does the browser's picture of it. */
const STILL = ':not([data-dragged])';

/**
 * Holds a collapsible card and what sits on its corner: hovered, or holding keyboard focus, it
 * keeps its card open, so a kept riven's bin doesn't fold the card it deletes (ABA-493).
 */
export const holdsOpen = style({});

const HELD = (target: string) =>
  `${holdsOpen}:hover ${target}, ${holdsOpen}:has([data-focus-visible]) ${target}`;

/** Holds a card, its column's width: a grid, as at a height of 100% a long text would run out of it. */
export const frame = style({
  display: 'grid',
  position: 'relative',
  width: fallbackVar(cardWidth, '152px'),
  height: fallbackVar(cardHeight, 'auto'),
  anchorName: anchor,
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
          // Over the sticky results (RunSection's 10), which would cut off a top row's card.
          [`&${STILL}:hover, [data-focus-visible] &${STILL}, &${STILL}:has([data-focus-visible]), ${HELD(`&${STILL}`)}`]:
            {
              zIndex: 11,
            },
        },
      },
    },
  },
]);

/** A selector for what is under an opened card: hovered or focused by keyboard, and not dragged. */
const OPEN = (target: string) => {
  const open = `${collapsible}${STILL}`;
  return `${open}:hover ${target}, [data-focus-visible] ${open} ${target}, ${open}:has([data-focus-visible]) ${target}, ${HELD(`${open} ${target}`)}`;
};

/** Anything in an opened card, for what it folds away (`CardFold.css.ts`). */
export const IN_OPEN = OPEN('&');

/** The card: it leans toward the pointer with a glare, and grows from its middle when opened. */
export const leaning = style({
  position: 'relative',
  // Its own depth, not its frame's: a perspective there would keep an opened card in a scroll box.
  transform: `perspective(600px) rotateX(${fallbackVar(rotateX, '0deg')}) rotateY(${fallbackVar(rotateY, '0deg')}) scale(${fallbackVar(lift, '1')})`,
  '::after': {
    content: '""',
    position: 'absolute',
    inset: 0,
    borderRadius: 'inherit',
    pointerEvents: 'none',
    background: `radial-gradient(circle at ${fallbackVar(glareX, '50%')} ${fallbackVar(glareY, '50%')}, ${theme.color.overlay.glare}, transparent 65%)`,
    opacity: fallbackVar(glow, '0'),
  },
  selectors: {
    // Folded at once, flat and without glare, so the browser's picture of the drag is too.
    '[data-dragged] > &': { transform: 'none', transition: 'none' },
    '[data-dragged] > &::after': { opacity: 0 },
  },
  '@media': {
    // Fixed until it has folded, so the scroll box doesn't cut it as it shrinks.
    [MOTION]: {
      transition: `transform ${EASE}, min-height ${EASE}, position 0s ${theme.motion.fast} allow-discrete`,
    },
    // No lean or glare where motion is reduced, whatever the pointer sets.
    [REDUCED_MOTION]: { transform: 'none', selectors: { '&::after': { opacity: 0 } } },
    [CAN_HOVER]: {
      selectors: {
        [`${collapsible} > &`]: {
          position: 'absolute',
          insetInline: 0,
          top: '50%',
          translate: '0 -50%',
          height: 'auto',
          minHeight: '100%',
          aspectRatio: 'auto',
        },
        [OPEN('> &')]: {
          minHeight: OPEN_HEIGHT,
          transitionDelay: '0s',
          boxShadow: `0 12px 24px ${theme.color.overlay.shadow}`,
        },
      },
    },
  },
  // Opened, placed on its frame out of any scroll box, which would cut off the picker's top and
  // bottom rows; collapsed, in its frame, so the scroll box clips it. The fallbacks are the frame's.
  '@supports': {
    '(anchor-name: --a)': {
      '@media': {
        [CAN_HOVER]: {
          selectors: {
            [`${collapsible} > &`]: {
              positionAnchor: anchor,
              top: 'anchor(center, 50%)',
              left: 'anchor(left, 0px)',
              right: 'auto',
              width: 'anchor-size(width, 100%)',
              minHeight: 'anchor-size(height, 100%)',
            },
            [OPEN('> &')]: { position: 'fixed' },
          },
        },
      },
    },
  },
});
