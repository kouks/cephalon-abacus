import { expect, it } from 'vitest';

import { TILT, tiltAt } from './tilt';

const box = { left: 100, top: 50, width: 200, height: 100 };

it('leans a card toward a pointer at its corner by the most it leans', () => {
  expect(tiltAt(box, 300, 50)).toEqual({ rotateX: TILT, rotateY: TILT, across: 1, down: 0 });
});

it('keeps a card flat under a pointer at its middle', () => {
  expect(tiltAt(box, 200, 100)).toEqual({ rotateX: 0, rotateY: 0, across: 0.5, down: 0.5 });
});

it('leans no further for a pointer past its edge', () => {
  expect(tiltAt(box, 0, 500)).toEqual({ rotateX: -TILT, rotateY: -TILT, across: 0, down: 1 });
});
