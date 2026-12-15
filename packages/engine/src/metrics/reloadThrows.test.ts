import { describe, expect, it } from 'vitest';

import { BLAST, GRENADE, attackOf, measureBuild, simulateBuild } from '@/testing/metrics';

/** The test rifle, and a grenade with its blast that each reload throws (the Catabolysts'). */
const THROWS = [attackOf('normal'), { ...GRENADE, onReload: true, ammoCost: 0 }, BLAST];

describe('what a reload throws (ABA-459)', () => {
  const plain = measureBuild();
  const throwing = measureBuild({ attacks: THROWS });
  const grenade = measureBuild({ attacks: [GRENADE, BLAST] }).perShot;

  it('is no firing mode, and leaves a shot and a burst as they are', () => {
    expect(throwing.byAttack.map(({ attackId }) => attackId)).toEqual(['normal']);
    expect(throwing.perShot).toBe(plain.perShot);
    expect(throwing.burstDps).toBe(plain.burstDps);
  });

  it('adds a throw a reload: 8 ÷ 61 a second, and one for each of the 12 magazines in reserve', () => {
    expect(grenade).toBeGreaterThan(0);
    // 45 shots at 8 a second, then a 2 s reload: 45 ÷ 61 of the time shooting, a reload every 45.
    expect(throwing.sustainedDps).toBeCloseTo(plain.sustainedDps + (grenade * 8) / 61, 6);
    expect(throwing.lifetimeDamage).toBeCloseTo(plain.lifetimeDamage + grenade * 12, 6);
  });

  it('lands as each reload starts in a fight', () => {
    const trace = simulateBuild({ attacks: THROWS, scenario: { duration: 20 } }).trace;
    const blasts = trace.filter((hit) => hit.perType.has('blast')).map(({ t }) => t);
    // The 45th shot at 5.5 s, its fire delay, then 2 s of reload: a reload starts every 7.625 s.
    expect(blasts).toEqual([5.625, 13.25]);
  });
});
