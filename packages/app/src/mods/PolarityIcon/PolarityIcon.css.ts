import { style } from '@vanilla-extract/css';

export const icon = style({ width: '1em', height: '1em', flex: 'none' });

export const solid = style({
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinejoin: 'round',
});

export const dashed = style([solid, { strokeDasharray: '2.6 3.4' }]);
