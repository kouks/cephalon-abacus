import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { compose, perType, physicalMod } from '@/testing/composition';

/** Phoenix Talons at its most: 30% of the whole base over the physical types. */
const TALONS = mod('talons', [add('damage.ipsFromBase', 0.3)], { kind: 'buff' });

/** A Heat Dagger's heavy hit: 520 in all, 155 of it Heat. */
const HEAT_DAGGER = { heat: 155, impact: 35, puncture: 190, slash: 140 };

describe('a share of the whole base over the physical types (the wiki’s Focus/Madurai page)', () => {
  it('is that share more of each type, on an attack with physical damage alone', () => {
    const hit = compose({ modules: [TALONS] });
    expect(perType(hit, 'ratio')).toEqual({ impact: 0.39, puncture: 0.39, slash: 0.52 });
  });

  it('counts an element in the whole but gives it none: the Heat Dagger’s 861 (T-15)', () => {
    const hit = compose({ damage: HEAT_DAGGER, modules: [TALONS] });
    expect(perType(hit, 'quantized')).toEqual({
      heat: 10 / 32,
      impact: 3 / 32,
      puncture: 17 / 32,
      slash: 12 / 32,
    });
    expect(hit.types.get('heat')?.ratio).toBeCloseTo(155 / 520, 12);
  });

  it('spreads by each type’s share after physical bonuses, which it comes after', () => {
    const jaggedEdge = physicalMod('jagged-edge', 'slash', 1);
    const hit = compose({ modules: [TALONS, jaggedEdge] });
    expect(perType(hit, 'ratio')).toEqual({
      impact: Number((0.3 + (0.3 * 0.3) / 1.4).toPrecision(10)),
      puncture: Number((0.3 + (0.3 * 0.3) / 1.4).toPrecision(10)),
      slash: Number((0.8 + (0.3 * 0.8) / 1.4).toPrecision(10)),
    });
  });

  it('names itself in each physical type’s bonuses', () => {
    const hit = compose({ modules: [TALONS] });
    const buckets = hit.types.get('slash')?.effects.map(({ bucket }) => bucket);
    expect(buckets).toEqual(['damage.ipsFromBase']);
  });

  it('does nothing for an attack with no physical damage', () => {
    expect(perType(compose({ damage: { heat: 100 }, modules: [TALONS] }))).toEqual({ heat: 100 });
  });
});
