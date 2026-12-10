import { expect, it } from 'vitest';

import { wheeledLeft } from './wheel';

const box = (scrollLeft: number) => ({ scrollLeft, scrollWidth: 1000, clientWidth: 400 });
const down = (deltaY: number, deltaMode = 0) => ({ deltaX: 0, deltaY, deltaMode });

it('scrolls right as the wheel goes down, and left as it goes up', () => {
  expect(wheeledLeft(box(100), down(50))).toBe(150);
  expect(wheeledLeft(box(100), down(-50))).toBe(50);
  expect(wheeledLeft(box(100), down(3, 1))).toBe(148);
});

it('stops at the ends, and leaves the page to scroll once there', () => {
  expect(wheeledLeft(box(580), down(50))).toBe(600);
  expect(wheeledLeft(box(600), down(50))).toBeUndefined();
  expect(wheeledLeft(box(0), down(-50))).toBeUndefined();
});

it('leaves a sideways wheel alone', () => {
  expect(wheeledLeft(box(100), { deltaX: 40, deltaY: 10, deltaMode: 0 })).toBeUndefined();
});
