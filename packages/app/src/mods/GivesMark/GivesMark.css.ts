import { style } from '@vanilla-extract/css';

/** As large as what holds it makes it. */
export const mark = style({
  flex: 'none',
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
});

export const core = style({ fill: 'currentColor', stroke: 'none' });
