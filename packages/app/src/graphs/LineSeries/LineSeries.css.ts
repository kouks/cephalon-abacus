import { createVar, style } from '@vanilla-extract/css';

export const lineColor = createVar();

export const svg = style({
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  overflow: 'visible',
  pointerEvents: 'none',
});

export const line = style({ fill: 'none', stroke: lineColor, strokeWidth: 2 });

export const dashed = style([line, { strokeDasharray: '5 4' }]);
