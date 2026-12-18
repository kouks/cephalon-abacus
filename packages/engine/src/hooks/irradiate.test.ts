import { describe, expect, it } from 'vitest';

import { irradiate } from './irradiate';

const on = (stacks: number, share = 1) =>
  irradiate({ stacks: new Map([['confusion', stacks]]), share });

describe('Secondary Irradiate (the wiki’s page, BIBLE §18)', () => {
  it('spreads 180% of a hit within 7 m on 10 Radiation stacks, and nothing on 9', () => {
    expect(on(10)).toEqual({ share: 1.8, reach: 7, likely: 1 });
    expect(on(9)).toBeUndefined();
  });

  it('counts 10 stacks as there as often as expected stacks pass 9', () => {
    expect(on(9.25)?.likely).toBeCloseTo(0.25, 9);
  });

  it('scales its share with the rank', () => {
    expect(on(10, 0.5)?.share).toBeCloseTo(0.9, 9);
  });
});
