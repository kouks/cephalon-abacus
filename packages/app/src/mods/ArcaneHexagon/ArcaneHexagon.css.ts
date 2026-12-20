import { style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

const box = style({
  position: 'relative',
  flex: 'none',
  display: 'block',
  width: '56px',
  height: '64px',
});

/** Its rim is its rarity's edge, and what is in it its rarity's ink. */
export const filled = styleVariants(theme.color.rarity, (r) => [
  box,
  {
    color: r.onPanel,
    fill: theme.color.surface.raised,
    stroke: r.edge,
    strokeWidth: 1.5,
  },
]);

export const empty = style([
  box,
  {
    fill: 'none',
    stroke: theme.color.line.control,
    strokeWidth: 1.25,
    strokeDasharray: '3 3',
  },
]);

export const shape = style({ display: 'block', width: '100%', height: '100%' });

export const inside = style({
  position: 'absolute',
  inset: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '2px',
  strokeDasharray: 'none',
});

export const mark = style({
  width: '16px',
  height: '16px',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.25,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
});

/** With no amount under it, as large as the hexagon holds well. */
export const markAlone = style([mark, { width: '24px', height: '24px', strokeWidth: 1.75 }]);

export const core = style({ fill: 'currentColor', stroke: 'none' });

export const amount = style({
  fontFamily: theme.font.display,
  fontSize: theme.size.md,
  fontWeight: theme.weight.bold,
  fontVariantNumeric: 'tabular-nums',
  lineHeight: theme.leading.tight,
});
