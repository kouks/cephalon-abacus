import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

type Setup = {
  readonly weaponId: string;
  readonly modules?: readonly string[];
  readonly head?: number;
  readonly aiming?: boolean;
};

/** A rank 30 weapon's first attack at a level 1 Lancer, on its body unless aimed at its head. */
const attackOf = ({ weaponId, modules = [], head = 0, aiming = false }: Setup) => {
  const instances = modules.map((moduleId) => ({ moduleId }));
  const build = { ...scenario.build, weaponId, modules: instances, aiming };
  const enemy = { ...scenario.enemy, id: 'lancer', level: 1 };
  const aim = { head, body: 1 - head };
  return must(
    buildMetrics(scenarioSchema.parse({ ...scenario, build, enemy, aim }), library).byAttack[0],
    'An attack',
  );
};

const damageOf = (setup: Setup) => {
  const { trace } = must(attackOf(setup).shots[0]?.shot.hits[0], 'A hit').hit;
  return [...trace.perType.values()].reduce((sum, damage) => sum + damage, 0);
};

describe('Meticulous Aim: +105% headshot damage, -45% body shot damage (its page, ABA-522)', () => {
  it('a body shot deals 55% of what it would, and a headshot 2.05 times', () => {
    const ratio = (head: number) =>
      damageOf({ weaponId: 'vulkar', modules: ['meticulous-aim'], head }) /
      damageOf({ weaponId: 'vulkar', head });
    expect(ratio(0)).toBeCloseTo(0.55, 9);
    expect(ratio(1)).toBeCloseTo(2.05, 9);
  });
});

describe('Lasting Purity: +60% damage while aiming, a multiplier of its own (its page, ABA-522)', () => {
  it('multiplies Serration’s, where adding would give 3.25 ÷ 2.65', () => {
    const modules = ['serration'];
    const ratio =
      damageOf({ weaponId: 'vulkar', modules: [...modules, 'lasting-purity'], aiming: true }) /
      damageOf({ weaponId: 'vulkar', modules, aiming: true });
    expect(ratio).toBeCloseTo(1.6, 9);
  });

  it('gives nothing without aiming', () => {
    const ratio =
      damageOf({ weaponId: 'vulkar', modules: ['lasting-purity'] }) /
      damageOf({ weaponId: 'vulkar' });
    expect(ratio).toBeCloseTo(1, 9);
  });
});

describe('the augments’ flat bonuses, added after the multipliers (their pages, ABA-522)', () => {
  it('Stinging Truth: the Viper’s 14 rounds are 54, and Slip Magazine’s +30% counts the 14 alone: 58', () => {
    const magazine = (modules: readonly string[]) =>
      attackOf({ weaponId: 'viper', modules }).stats.magazine?.value;
    expect(magazine(['stinging-truth'])).toBe(54);
    expect(magazine(['stinging-truth', 'slip-magazine'])).toBe(58);
  });

  it('Entropy Burst: the Supra’s 30% status chance is 50%, not 36%', () => {
    const { stats } = attackOf({ weaponId: 'supra', modules: ['entropy-burst'] });
    expect(stats.statusChance.value).toBeCloseTo(0.5, 9);
  });
});
