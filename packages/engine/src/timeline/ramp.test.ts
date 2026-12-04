import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { makeLibrary } from '@/testing/build';

import type { RampStart } from './ramp';
import { rampedUp, rampedValue, rampsAfter, stepAt, valueAt } from './ramp';
import type { Stack, Statuses } from './statuses';

const library = makeLibrary([]);
const HEAT = must(library.statuses.get('ignite'), 'Heat');
const STRIP = must(HEAT.effects?.[0], 'Heat strips armor');
const RAMP = must(STRIP.ramp, 'Heat’s strip ramps');

/** A Heat instance that began at 0 s from nothing, and ends at 6 s. */
const FROM_NOTHING: RampStart = { since: 0, from: 0 };
const lasting = (at: number, change: object = {}) => ({ at, endsAt: 6, scale: 1, ...change });

/** The strip at each step: (1 − 50%)^(step ÷ 4) − 1, the wiki's 0%, 15.9%, 29.3%, 40.5%, 50%. */
const STRIPS = [0, 1, 2, 3, 4].map((step) => valueAt(STRIP, RAMP, step));

const heatAt = (endsAt: number, amount = 1): Statuses =>
  new Map([['ignite', [{ amount, duration: 6, endsAt } satisfies Stack]]]);

describe('Heat’s armor strip (BIBLE §8, the wiki’s Heat page)', () => {
  it('is the wiki’s 0%, 15.9%, 29.3%, 40.5% and 50% at its steps', () => {
    expect(STRIPS.map((value) => Math.round(value * 1000) / 10)).toEqual([
      0, -15.9, -29.3, -40.5, -50,
    ]);
  });

  it('ramps a step every 0.5 s from the first proc, to the most at 2 s', () => {
    const steps = [0, 0.4, 0.5, 1, 1.5, 2, 5].map((at) => stepAt(RAMP, FROM_NOTHING, lasting(at)));
    expect(steps).toEqual([0, 0, 1, 2, 3, 4, 4]);
  });

  it('ramps slower with status duration: a step a second with +100%', () => {
    const steps = [0.5, 1, 3.9, 4].map((at) =>
      stepAt(RAMP, FROM_NOTHING, lasting(at, { scale: 2 })),
    );
    expect(steps).toEqual([0, 1, 3, 4]);
  });

  it('comes back a step every 1.5 s once the instance ends, to none 6 s on', () => {
    const steps = [6, 7.4, 7.5, 9, 10.5, 12, 20].map((at) =>
      stepAt(RAMP, FROM_NOTHING, lasting(at)),
    );
    expect(steps).toEqual([4, 4, 3, 2, 1, 0, 0]);
  });

  it('comes back slower with status duration too: 12.6 s with Lasting Sting’s +110% (T-57)', () => {
    const steps = [12.6, 15.7, 15.75, 18.9, 22.05, 25.2].map((at) =>
      stepAt(RAMP, FROM_NOTHING, lasting(at, { endsAt: 12.6, scale: 2.1 })),
    );
    expect(steps).toEqual([4, 4, 3, 2, 1, 0]);
  });

  it('comes back from as far as it got, if the instance ended before the most', () => {
    const short = (at: number) => stepAt(RAMP, FROM_NOTHING, lasting(at, { endsAt: 1.2 }));
    expect([1.2, 2.7, 4.2].map(short)).toEqual([2, 1, 0]);
  });

  it('is as likely as its instance is there, in expected value', () => {
    const state = { at: 3, statuses: heatAt(6, 0.5), ramps: new Map([['ignite', FROM_NOTHING]]) };
    expect(rampedValue(HEAT, STRIP, state)).toBeCloseTo(must(STRIPS[4], 'The most') * 0.5, 12);
  });

  it('is none without a start, as before any proc', () => {
    expect(rampedValue(HEAT, STRIP, { at: 3, statuses: heatAt(6) })).toBe(0);
  });
});

describe('where a new Heat instance’s strip begins', () => {
  const ended = { at: 7.5, statuses: heatAt(6), ramps: new Map([['ignite', FROM_NOTHING]]) };
  const landing = (rampResumesWhereItIs: boolean) => ({
    library,
    assumptions: { rampResumesWhereItIs },
  });

  it('is where the last one has come back to, 3 steps 1.5 s after it ended (T-57)', () => {
    const ramps = rampsAfter(ended, heatAt(13.5), landing(true));
    expect(ramps.get('ignite')).toEqual({ since: 7.5, from: 3 });
  });

  it('is none without rampResumesWhereItIs', () => {
    expect(rampsAfter(ended, heatAt(13.5), landing(false)).get('ignite')).toEqual({
      since: 7.5,
      from: 0,
    });
  });

  it('stays put for a proc that joins an instance that goes on: procs don’t speed it up', () => {
    const going = { ...ended, at: 3 };
    expect(rampsAfter(going, heatAt(9), landing(true)).get('ignite')).toEqual(FROM_NOTHING);
  });

  it('is all the way up for Heat a scenario puts on the enemy', () => {
    expect(rampedUp(heatAt(Number.POSITIVE_INFINITY), library).get('ignite')).toEqual({
      since: 0,
      from: 4,
    });
  });
});
