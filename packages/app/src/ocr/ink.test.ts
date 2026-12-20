import { expect, it } from 'vitest';

import { inkOf, scaleOf } from './ink';

const [SIDE, DARK, PURPLE, WHITE] = [64, [24, 24, 33], [174, 134, 219], [255, 255, 255]];

/** A dark square with a riven's purple stroke, 3 wide, down column 10, and a white block 40 wide. */
const card = (dim: number) => {
  const pixels = new Uint8ClampedArray(SIDE * SIDE * 4);
  for (let at = 0; at < SIDE * SIDE; at++) {
    const x = at % SIDE;
    const colour = x >= 9 && x <= 11 ? PURPLE : x >= 20 && x < 60 ? WHITE : DARK;
    pixels.set([...colour.map((channel) => channel * dim), 255], at * 4);
  }
  return pixels;
};

/** The square inked, and a pixel of its middle row: 0 where it is ink, 255 where it isn't. */
const inked = (pixels: Uint8ClampedArray) => {
  inkOf(pixels, SIDE);
  return (x: number) => pixels[(32 * SIDE + x) * 4];
};

it('draws a thin stroke black, whatever its colour, and wide bright areas and the dark white', () => {
  const at = inked(card(1));
  expect([at(10), at(2), at(40)]).toEqual([0, 255, 255]);
});

it('reads the same however bright the screen', () => {
  const at = inked(card(0.6));
  expect([at(10), at(2), at(40)]).toEqual([0, 255, 255]);
});

it('leaves every pixel opaque', () => {
  const pixels = card(1);
  inkOf(pixels, SIDE);
  expect(pixels.filter((_, at) => at % 4 === 3).every((alpha) => alpha === 255)).toBe(true);
});

it('scales a riven’s card, or the arsenal, to the size its text reads best at (ABA-354)', () => {
  expect([scaleOf(331, 447), scaleOf(500, 675), scaleOf(900, 1200)]).toEqual([2.2, 1.5, 1]);
  expect([scaleOf(2560, 1440), scaleOf(3840, 2160)]).toEqual([1.5625, 1.0416666666666667]);
});
