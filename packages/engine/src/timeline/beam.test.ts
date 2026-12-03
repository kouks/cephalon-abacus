import { describe, expect, it } from 'vitest';

import { rampAt } from './beam';

/** Amprex's beam: 30% at first, all of it after 0.6 s on, back over 2 s once off for 0.8 s. */
const BEAM = { rampStartPct: 0.3, rampTime: 0.6, decayDelay: 0.8, decayTime: 2 };

describe('a beam’s ramp (BIBLE §9, ABA-26)', () => {
  it('starts at its start share', () => {
    expect(rampAt(BEAM, undefined, 0)).toBe(0.3);
  });

  it('ramps to all of its damage over 0.6 s on the target', () => {
    expect(rampAt(BEAM, { at: 0, share: 0.3 }, 0.3)).toBeCloseTo(0.65, 12);
    expect(rampAt(BEAM, { at: 0.3, share: 0.65 }, 0.6)).toBeCloseTo(1, 12);
    expect(rampAt(BEAM, { at: 0.6, share: 1 }, 0.7)).toBe(1);
  });

  it('keeps its ramp through a pause of up to 0.8 s, then goes back over 2 s', () => {
    expect(rampAt(BEAM, { at: 0, share: 1 }, 0.8)).toBe(1);
    expect(rampAt(BEAM, { at: 0, share: 1 }, 1.8)).toBeCloseTo(0.65, 12);
    expect(rampAt(BEAM, { at: 0, share: 1 }, 5)).toBe(0.3);
  });
});
