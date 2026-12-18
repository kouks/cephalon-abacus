import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { aggregate, totalOf } from './aggregate';
import type { StatStep } from './steps';
import { bucketSteps, chainSteps, endOf, scaledSteps } from './steps';
import type { Contribution } from './types';

const OPS = ['STACKING_MULTIPLY', 'MULTIPLY', 'ADD', 'OVERRIDE'] as const;

const value = fc.double({ min: -3, max: 5, noNaN: true, noDefaultInfinity: true });

const contribution = fc
  .record({ op: fc.constantFrom(...OPS), value })
  .map(({ op, value: amount }): Contribution => ({
    source: { id: 'mod', name: 'Mod' },
    bucket: 'b',
    op,
    value: amount,
  }));

const bucket = fc.record({
  contributions: fc.array(contribution, { maxLength: 6 }),
  max: fc.option(value, { nil: undefined }),
});

const sum = (step: StatStep) => step.parts.reduce((total, part) => total + part.value, 0);

/** What a step's parts come to from what went in, read as its `how` says. */
const READ: Partial<Record<StatStep['how'], (step: StatStep) => number>> = {
  stack: (step) => step.from * (1 + sum(step)),
  each: (step) => step.parts.reduce((product, part) => product * (1 + part.value), step.from),
  add: (step) => step.from + sum(step),
  set: (step) => Math.max(...step.parts.map((part) => part.value)),
};

const same = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));

/** A step that starts where the last ended, and whose parts come to its value. */
const readsRight = (before: number, step: StatStep) => {
  expect(step.from).toBe(before);
  expect(same(READ[step.how]?.(step) ?? step.value, step.value)).toBe(true);
  return step.value;
};

describe("a bucket's steps (ABA-582)", () => {
  it('end where aggregate does, for any bucket and value', () => {
    fc.assert(
      fc.property(bucket, value, ({ contributions, max }, from) => {
        const total = totalOf('b', contributions, max === undefined ? {} : { max });
        // `===`, not Object.is: a step that adds nothing to -0 reads 0.
        expect(endOf(bucketSteps(total, from), from) === aggregate(total, from)).toBe(true);
      }),
    );
  });

  it('read right: each from where the last ended, and its parts come to its value', () => {
    fc.assert(
      fc.property(bucket, value, ({ contributions }, from) => {
        bucketSteps(totalOf('b', contributions, {}), from).reduce(readsRight, from);
      }),
    );
  });

  it('are none where nothing adds to the bucket', () => {
    expect(bucketSteps(totalOf('b', [], {}), 2)).toEqual([]);
  });

  it('take one op at a time, the cap last: 10 × (1 + 50%) × (1 + 100%) + 5, at most 30', () => {
    const [stack, each, add] = OPS.map((op, index) => ({
      source: { id: `mod-${String(index)}`, name: 'Mod' },
      bucket: 'b',
      op,
      value: [0.5, 1, 5][index] ?? 0,
    }));
    const steps = bucketSteps(
      totalOf(
        'b',
        [stack, each, add].flatMap((c) => c ?? []),
        { max: 30 },
      ),
      10,
    );
    expect(steps.map(({ how, from, value: to }) => [how, from, to])).toEqual([
      ['stack', 10, 15],
      ['each', 15, 30],
      ['add', 30, 35],
      ['atMost', 35, 30],
    ]);
  });

  it('count a bucket its total scales as it does: a bow’s fire rate twice', () => {
    const lethalTorrent: Contribution = {
      source: { id: 'lethal-torrent', name: 'Lethal Torrent' },
      bucket: 'fireRate',
      op: 'STACKING_MULTIPLY',
      value: 0.6,
    };
    const total = {
      ...totalOf('fireRate', [lethalTorrent], {}),
      stacking: 1.2,
      scaled: { bucket: 'fireRate', by: 2, why: 'bow' as const },
    };
    const [step] = bucketSteps(total, 1);
    expect(step?.parts).toEqual([
      { value: 1.2, contribution: lethalTorrent, scaled: { by: 2, why: 'bow' } },
    ]);
    expect(step?.value).toBeCloseTo(2.2, 12);
  });
});

describe('steps through totals, and scaled', () => {
  const serration: Contribution = {
    source: { id: 'serration', name: 'Serration' },
    bucket: 'damage.base',
    op: 'STACKING_MULTIPLY',
    value: 1.5,
  };
  const flat: Contribution = { ...serration, bucket: 'flat', op: 'ADD', value: 10 };

  it('run each total from where the last ended', () => {
    const steps = chainSteps(
      [totalOf('damage.base', [serration], {}), totalOf('flat', [flat], {})],
      100,
    );
    expect(steps.map(({ from, value: to }) => [from, to])).toEqual([
      [100, 250],
      [250, 260],
    ]);
  });

  it('scale what is added as it is, and leave what multiplies alone', () => {
    const steps = chainSteps(
      [totalOf('damage.base', [serration], {}), totalOf('flat', [flat], {})],
      100,
    );
    const scaled = scaledSteps(steps, 0.5);
    expect(scaled.map(({ from, value: to }) => [from, to])).toEqual([
      [50, 125],
      [125, 130],
    ]);
    expect(scaled.map(({ parts }) => parts[0]?.value)).toEqual([1.5, 5]);
  });
});
