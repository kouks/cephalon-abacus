import { expect, it } from 'vitest';

import { inkOf, scaleOf } from './ink';

it('draws what is bright in any colour black, and the rest white, opaque', () => {
  const pixels = new Uint8ClampedArray([
    ...[250, 248, 240, 255], // white text
    ...[255, 140, 40, 128], // orange text
    ...[120, 60, 180, 255], // purple card
    ...[200, 200, 200, 255], // grey, not quite bright
  ]);
  inkOf(pixels);
  expect([...pixels]).toEqual([
    ...[0, 0, 0, 255],
    ...[0, 0, 0, 255],
    ...[255, 255, 255, 255],
    ...[255, 255, 255, 255],
  ]);
});

it('scales a small screenshot up twice, a 4K one not at all', () => {
  expect([scaleOf(1246), scaleOf(2560), scaleOf(3840)]).toEqual([2, 1.5625, 1.0416666666666667]);
});
