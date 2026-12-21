import { globalStyle, keyframes } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { MOTION } from '@/ui/Control.css';
import { INSIDE_TAB } from '@/ui/Tabs/Tabs.css';

/** On the control the tutorial's step means: a ring in a glow, and neither moves anything. */
export const RING = 'data-tutorial-ring';

const tint = (share: number) =>
  `color-mix(in srgb, ${theme.color.accent.base} ${String(share)}%, transparent)`;

/** A glow, and as a step starts, a band that leaves the ring and fades, twice. */
const glowing = (glow: string, inset = '') => {
  const pulse = keyframes({
    from: { boxShadow: `${glow}, ${inset}0 0 0 7px ${tint(55)}` },
    to: { boxShadow: `${glow}, ${inset}0 0 0 24px ${tint(0)}` },
  });
  return {
    boxShadow: glow,
    '@media': { [MOTION]: { animation: `${pulse} 500ms ease-out 2` } },
  };
};

/** Those that fill a box which clips what is past its edge: it is all inside them. */
const FLUSH = ['results', 'conditionals', 'buffs', 'buff-list', 'graph', 'lanes', 'events'];

const flush = `:is(${FLUSH.map((mark) => `[data-tutorial="${mark}"]`).join(', ')})`;

globalStyle(`[${RING}]:not(${flush})`, glowing(`0 0 0 4px ${tint(16)}, 0 0 20px 8px ${tint(32)}`));

/** Focused by keyboard, it shows that ring in place of this one, in the same glow. */
globalStyle(`[${RING}]:not([data-focus-visible])`, {
  outline: `3px solid ${theme.color.accent.base}`,
  outlineOffset: '4px',
});

globalStyle(`${flush}[${RING}]`, { position: 'relative', outlineOffset: '-3px' });

/** Over what is in it, whose own grounds would cover a glow of the box's. */
globalStyle(`${flush}[${RING}]::before`, {
  content: '',
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',
  ...glowing(`inset 0 0 20px 4px ${tint(30)}`, 'inset '),
});

globalStyle(`[role="tab"][${RING}]`, {
  outlineOffset: INSIDE_TAB,
  ...glowing(`inset 0 0 12px 3px ${tint(30)}`, 'inset '),
});
