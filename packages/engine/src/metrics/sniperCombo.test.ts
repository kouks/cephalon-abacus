import { describe, expect, it } from 'vitest';

import type { HitTrace } from '@/trace/hitTrace';
import { attackOf, measureBuild, simulateBuild } from '@/testing/metrics';

/** One shot a second, sure to proc. */
const SHOT = attackOf('normal', { fireRate: 1, statusChance: 1 });

type Setup = {
  readonly build?: object;
  readonly minHits?: number;
  readonly scenario?: object;
  readonly sniperComboInSeeds?: boolean;
};

const setupOf = ({ build = {}, minHits = 5, scenario = {}, ...assumptions }: Setup) => ({
  attacks: [SHOT],
  weaponChange: { sniperCombo: { minHits, reset: 2 } },
  build: { aiming: true, ...build },
  scenario,
  assumptions,
});

const sniperOf = ({ factors }: HitTrace) =>
  factors.find(({ name }) => name === 'sniperCombo')?.value;

describe('a sniper rifle’s shot combo in closed form (BIBLE §4)', () => {
  const at = (sniperCombo: number, setup: Setup = {}) =>
    measureBuild(setupOf({ build: { sniperCombo }, ...setup }));
  const none = at(0);

  it('multiplies every hit, its own counted: Vectis Prime at 3, 4 and 14 before it (T-81)', () => {
    expect([3, 4, 14].map((hits) => at(hits).perShot / none.perShot)).toEqual([
      1,
      expect.closeTo(1.5, 12),
      expect.closeTo(2, 12),
    ]);
    expect(none.trace[0] && sniperOf(none.trace[0])).toBe(1);
  });

  it('counts every pellet of the shot: 2 pellets at 3 are 1.5x, at 2 not (T-81)', () => {
    const twin = (sniperCombo: number) =>
      measureBuild({
        ...setupOf({ build: { sniperCombo } }),
        attacks: [{ ...SHOT, multishot: 2 }],
      });
    expect([twin(2), twin(3)].map(({ trace }) => trace[0] && sniperOf(trace[0]))).toEqual([1, 1.5]);
  });

  it('counts only while aiming, and says nothing of it', () => {
    const hip = measureBuild(setupOf({ build: { aiming: false, sniperCombo: 15 } }));
    expect([hip.trace[0] && sniperOf(hip.trace[0]), hip.perShot]).toEqual([
      undefined,
      none.perShot,
    ]);
    expect(none.warnings).not.toContainEqual(expect.objectContaining({ code: 'leftOut' }));
  });

  it('is in its procs’ seeds, if sniperComboInSeeds (T-81)', () => {
    const seedOf = (hits: number, sniperComboInSeeds: boolean) =>
      at(hits, { sniperComboInSeeds }).trace[0]?.dots[0]?.seed ?? 0;
    expect(seedOf(15, true) / seedOf(0, true)).toBeCloseTo(2, 12);
    expect(seedOf(15, false) / seedOf(0, false)).toBeCloseTo(1, 12);
  });
});

describe('a sniper rifle’s shot combo in a fight (BIBLE §4)', () => {
  const shots = (setup: Setup) => simulateBuild(setupOf(setup)).trace.map(sniperOf);

  it('adds each hit: 1.5x from the 2nd hit at 2, and 2x from the 6th', () => {
    const fought = shots({ minHits: 2, scenario: { duration: 6.5 } });
    expect(fought).toEqual([1, 1.5, 1.5, 1.5, 1.5, 2, 2]);
  });

  it('drops one hit each 2 s without one: from 2 at 2, shots 5 s apart are at 2, 1 and 0', () => {
    const slow = { ...SHOT, fireRate: 0.2 };
    const fought = simulateBuild({
      ...setupOf({ minHits: 2, build: { sniperCombo: 2 }, scenario: { duration: 10.5 } }),
      attacks: [slow],
    }).trace.map(sniperOf);
    expect(fought).toEqual([1.5, 1.5, 1]);
  });

  it('takes one off for each shot that misses: from 6 at 2, 6, 5, 3, 2 and 0', () => {
    const missing = { build: { sniperCombo: 6 }, minHits: 2 };
    const fought = shots({
      ...missing,
      scenario: { duration: 4.5, aim: { head: 0, body: 1, missBy: 100 } },
    });
    expect(fought).toEqual([2, 2, 1.5, 1.5, 1]);
  });
});
