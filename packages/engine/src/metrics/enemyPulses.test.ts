import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import type { DotStack } from '@abacus/data/schema/scenario';
import { enemy } from '@abacus/data/testing/fixtures';

import { attackOf, measureBuild } from '@/testing/metrics';

/** A hit of 40 Gas, which never crits unless it says so. */
const GAS = attackOf('normal', { damage: { gas: 40 } });

const SHIELDED = { ...enemy, id: 'shielded', baseShield: 100 };

/** The headline hit, with the pulses of these DoT stacks on the enemy, and the warnings. */
const pulsesWith = (dots: readonly DotStack[], change: object = {}, attack: object = GAS) => {
  const neutral = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [], dots };
  const result = measureBuild({
    attacks: [attack],
    enemies: [SHIELDED],
    scenario: { enemy: { ...neutral, ...change } },
  });
  const hit = must(result.byAttack[0]?.shots[0]?.shot.hits[0], 'A hit');
  return { ...hit, warnings: result.warnings };
};

const gas = (count: number, tier = 0): DotStack => ({ status: 'gas-cloud', tier, count });

describe('the pulses of the DoT stacks a scenario puts on the enemy (BIBLE §8, T-51)', () => {
  it('add up the stacks’ seeds, each the hit’s, with one +1: (3 × 40 + 1) × 0.5, not 3 × 20.5', () => {
    const [pulse, ...others] = pulsesWith([gas(3)]).pulses;
    expect(others).toEqual([]);
    expect(pulse).toMatchObject({ status: 'gas-cloud', seed: 120, damage: 60.5, layer: 'health' });
    expect(pulse?.stacks).toEqual([{ share: 3, seed: 40 }]);
    expect(pulse?.factors[0]).toMatchObject({ name: 'seed', value: 121 });
  });

  it('give a stack of a crit tier the seed of a hit of that tier', () => {
    const critting = attackOf('normal', { damage: { gas: 40 }, flags: ['canCrit'] });
    const { pulses, hit } = pulsesWith([gas(1), gas(1, 1)], {}, critting);
    const multiplier = hit.crit.multiplier.value;
    expect(pulses[0]?.stacks.map(({ seed }) => seed)).toEqual([40, 40 * multiplier]);
    expect(pulses[0]?.seed).toBeCloseTo(40 + 40 * multiplier, 4);
  });

  it('are one for each status whose stacks tick together, in the order stated', () => {
    const electricity = { status: 'tesla-chain', tier: 0, count: 2 };
    const { pulses } = pulsesWith([electricity, gas(1)]);
    expect(pulses.map(({ status, damage }) => [status, damage])).toEqual([
      ['tesla-chain', 40.5],
      ['gas-cloud', 20.5],
    ]);
  });

  it('are Heat’s too, whose stacks merge into one instance (ABA-79)', () => {
    const heat = attackOf('normal', { damage: { heat: 40 } });
    const { pulses } = pulsesWith([{ status: 'ignite', tier: 0, count: 2 }], {}, heat);
    expect(pulses.map(({ status, seed, damage }) => [status, seed, damage])).toEqual([
      ['ignite', 80, 40.5],
    ]);
  });

  it('are none of a status whose stacks tick alone, or that the library lacks, which warn', () => {
    const { pulses, warnings } = pulsesWith([
      { status: 'bleed', tier: 0, count: 1 },
      { status: 'nothing', tier: 0, count: 1 },
    ]);
    expect(pulses).toEqual([]);
    expect(warnings).toEqual([
      { code: 'ticksAlone', status: 'bleed' },
      { code: 'unknownStatus', status: 'nothing' },
    ]);
  });

  it('keep Gas’s 10 newest stacks, the last stated being the newest, and warn of the rest', () => {
    const critting = attackOf('normal', { damage: { gas: 40 }, flags: ['canCrit'] });
    const { pulses, warnings } = pulsesWith([gas(5, 1), gas(8)], {}, critting);
    const stacks = pulses[0]?.stacks ?? [];
    expect(stacks.map(({ share, seed }) => [share, Math.round(seed)])).toEqual([
      [2, 80],
      [8, 40],
    ]);
    expect(warnings).toEqual([
      { code: 'statusAboveMost', status: 'gas-cloud', stacks: 13, most: 10 },
    ]);
  });

  it('wear the layers down as a tick does: 5% of what is left of one that breaks shields', () => {
    const shielded = { id: 'shielded', left: { shield: 10 } };
    const [pulse] = pulsesWith([gas(3)], shielded).pulses;
    expect(pulse?.layer).toBe('shield');
    const [shield, health] = pulse?.applied.dealt ?? [];
    expect(shield).toEqual({ layer: 'shield', shown: 58, applied: 10 });
    expect([health?.layer, health?.shown]).toEqual(['health', 3]);
    expect(health?.applied).toBeCloseTo((60.5 - 10) * 0.05, 9);
  });

  it('change nothing about the hit itself, and are none without stacks', () => {
    const plain = pulsesWith([]);
    const stacked = pulsesWith([gas(3)]);
    expect(plain.pulses).toEqual([]);
    expect(stacked.hit.total).toBe(plain.hit.total);
    expect(stacked.dealt).toEqual(plain.dealt);
  });
});
