import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { hit, LAYER_RULES } from '@/testing/hit';

/** Secondary Fortifier at rank 5: x8 damage to Overguard (its wiki page). */
const FORTIFIER = mod('secondary-fortifier', [add('damage.overguard', 7, { op: 'MULTIPLY' })]);

const on = (layer: 'overguard' | 'health') => ({
  layer,
  armor: 0,
  rules: LAYER_RULES,
  left: { overguard: 1e6, shield: 0, health: 1e6 },
});

/** One hit of the test rifle, with a bleed, never a crit. */
const hitOn = (layer: 'overguard' | 'health', modules: readonly { readonly id: string }[]) =>
  hit({
    modules,
    attack: { critChance: 0, forcedProcs: [{ status: 'bleed', count: 1 }] },
    defence: on(layer),
  });

describe('Secondary Fortifier (the wiki’s page, ABA-314)', () => {
  it('deals x8 to Overguard, its hits and their ticks', () => {
    const plain = hitOn('overguard', []);
    const fortified = hitOn('overguard', [FORTIFIER]);
    expect(fortified.total / plain.total).toBeCloseTo(8, 9);
    const tick = (result: typeof plain) => result.trace.dots[0]?.damage ?? 0;
    expect(tick(fortified) / tick(plain)).toBeCloseTo(8, 9);
  });

  it('deals nothing more to health', () => {
    expect(hitOn('health', [FORTIFIER]).total).toBeCloseTo(hitOn('health', []).total, 9);
  });

  it('adds no factor to a build without a bonus to Overguard', () => {
    const names = hitOn('overguard', []).trace.factors.map(({ name }) => name);
    expect(names).not.toContain('overguard');
  });
});
