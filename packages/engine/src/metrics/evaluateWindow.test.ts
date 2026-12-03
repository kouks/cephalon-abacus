import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import { enemy } from '@abacus/data/testing/fixtures';

import { attackOf, measureBuild } from '@/testing/metrics';

/** An enemy with 2,400 shields at most and 10,000 health, no armor. */
const SHIELDED = { ...enemy, id: 'shielded', baseShield: 2400, baseHealth: 10_000 };

/** The test rifle, which never crits, on the shielded enemy as the scenario leaves it. */
const measureOn = (change: object) =>
  measureBuild({
    attacks: [attackOf('normal', { statusChance: 0 })],
    enemies: [SHIELDED],
    scenario: {
      enemy: { id: 'shielded', level: 1, steelPath: false, modifiers: [], ...change },
    },
  });

const hitOf = (result: ReturnType<typeof measureOn>) =>
  must(result.byAttack[0]?.shots[0]?.shot.hits[0], 'A hit');

describe('evaluate in the shield gate’s window (BIBLE §10, T-49)', () => {
  const gone = measureOn({ left: { shield: 0 } });
  const broken = measureOn({ broken: ['shield'] });

  it('deals 5% of what a hit on health would, in every number', () => {
    expect(broken.perShot).toBeCloseTo(gone.perShot * 0.05, 9);
    expect(broken.burstDps).toBeCloseTo(gone.burstDps * 0.05, 9);
    expect(broken.layer).toBe('health');
  });

  it('shows what the game shows: the shields what they took less 5%, and health 5%', () => {
    const full = gone.perShot;
    const [tier] = hitOf(broken).dealt;
    expect(tier?.dealt.map(({ layer, shown }) => [layer, shown])).toEqual([
      ['shield', Math.round(full) - Math.round(full * 0.05)],
      ['health', Math.round(full * 0.05)],
    ]);
  });

  it('leaves the shields at none, whatever the scenario says is left', () => {
    const left = measureOn({ left: { shield: 300 }, broken: ['shield'] });
    expect(left.perShot).toBeCloseTo(broken.perShot, 9);
  });

  it('is shut once the scenario says nothing broke: the hit meets health in full', () => {
    const [tier] = hitOf(gone).dealt;
    expect(tier?.dealt.map(({ layer }) => layer)).toEqual(['health']);
  });
});
