import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import type { DamageType } from '@abacus/data/schema/damageType';

import type { LayeredHit, LayersLeft } from './applyHit';
import { applyHit } from './applyHit';
import { partTraced } from './parts';

const even = (type: DamageType, damage: number): LayeredHit => {
  const map = new Map([[type, damage]]);
  return { overguard: map, shield: map, health: map };
};

const left = (change: Partial<LayersLeft>): LayersLeft => ({
  overguard: 0,
  shield: 0,
  health: 1000,
  ...change,
});

const ON = { isWeakPoint: true, isShownInOwnTerms: true, isGated: false };

const shownOn = (applied: ReturnType<typeof applyHit>) =>
  applied.dealt.map(({ layer, shown }) => [layer, shown]);

describe('a part with health of its own (BIBLE §11)', () => {
  /** T-43: a Scaldra Jaeger's backpack has 200; Lato's yellows show 183, then 349. */
  it('loses what health shows, and the hit that breaks it shows 2 × the hit − what it had left', () => {
    const first = applyHit(left({}), even('slash', 183), { ...ON, partLeft: 200 });
    expect(shownOn(first)).toEqual([['health', 183]]);
    expect(first.partLeft).toBe(17);
    const second = applyHit(first.left, even('slash', 183), { ...ON, partLeft: 17 });
    expect(shownOn(second)).toEqual([['health', 349]]);
    expect(second.partLeft).toBe(0);
    expect(second.left.health).toBe(1000 - 2 * 183);
  });

  /** T-7: a Crewman's helmet takes only what health does, so it breaks once the shields are gone. */
  it('loses only the whole number health shows past the shields: 997 = 2 × 548 − 99', () => {
    const breaking = applyHit(left({ shield: 547 }), even('radiation', 548.44), {
      ...ON,
      partLeft: 100,
    });
    expect(breaking.partLeft).toBe(99);
    const next = applyHit(breaking.left, even('radiation', 548.44), {
      ...ON,
      partLeft: must(breaking.partLeft, 'A part with health'),
    });
    expect(shownOn(next)).toEqual([['health', 997]]);
  });

  it('shows a plain hit once it is broken', () => {
    const applied = applyHit(left({}), even('slash', 183), { ...ON, partLeft: 0 });
    expect(shownOn(applied)).toEqual([['health', 183]]);
    expect(applied.partLeft).toBe(0);
  });

  it('changes nothing on a part without health of its own', () => {
    expect(applyHit(left({}), even('slash', 183), ON).partLeft).toBeUndefined();
  });
});

describe('the trace of a hit on a part', () => {
  it('names the part, and what it had left where it has health of its own', () => {
    const parts = new Map([['backpack', [17]]]);
    expect(partTraced({ id: 'backpack' }, parts)).toEqual({ part: { id: 'backpack', health: 17 } });
    expect(partTraced({ id: 'body' }, parts)).toEqual({ part: { id: 'body' } });
  });
});
