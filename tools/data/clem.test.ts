import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate, simulate } from '#engine/api.ts';

import { realLibrary as library } from './realAttack.ts';

/**
 * The seed modules that hit a shotgun's headshots hardest, with the aura and arcanes: what makes the
 * seed shotguns, which deal the most to Clem unmodded, the strongest builds there are of them.
 */
const STRONGEST = [
  'primed-point-blank',
  'galvanized-hell',
  'primed-ravage',
  'blunderbuss',
  'primed-charged-shell',
  'contagious-spread',
  'galvanized-savvy',
  'incendiary-coat',
  'primary-merciless',
  'corrosive-projection',
  'arcane-avenger',
];

const fightOn = (weaponId: string, moduleIds: readonly string[], faction?: string) =>
  scenarioSchema.parse({
    ...scenario,
    build: { ...scenario.build, weaponId, modules: moduleIds.map((moduleId) => ({ moduleId })) },
    enemy: {
      id: 'clem',
      level: 9999,
      steelPath: false,
      modifiers: [],
      ...(faction && { faction }),
    },
    aim: { head: 1, body: 0 },
    duration: 60,
    killRate: 1,
  });

const burstOf = (weaponId: string, moduleIds: readonly string[], faction?: string) =>
  must(evaluate(fightOn(weaponId, moduleIds, faction), library).byAttack[0], 'An attack').burstDps;

describe('Clem, the app’s default target (ABA-186)', () => {
  it.each(['tigris-prime', 'felarx'])(
    'outlives 60 s of the strongest seed build of %s at level 9999, every shot a headshot',
    (weaponId) => {
      const scenarioOf = fightOn(weaponId, STRONGEST);
      const { warnings, byAttack } = evaluate(scenarioOf, library);
      expect(warnings.filter(({ code }) => code !== 'leftOut')).toEqual([]);
      const fight = simulate(scenarioOf, library);
      expect([fight.timeToKill, fight.lasted]).toEqual([undefined, 60]);
      // A margin past luck: 60 s at its burst DPS is under 1% of its health.
      const health = must(fight.enemy, 'Its stats').health.value;
      expect((must(byAttack[0], 'An attack').burstDps * 60) / health).toBeLessThan(0.01);
    },
  );

  it('has the layers its switches give: about a billion shields and 250 million Overguard at level 9999 on the Steel Path (ABA-500)', () => {
    const scenarioOf = scenarioSchema.parse({
      ...fightOn('felarx', []),
      enemy: { id: 'clem-shielded-overguarded', level: 9999, steelPath: true, modifiers: [] },
      duration: 1,
    });
    const enemy = must(simulate(scenarioOf, library).enemy, 'Its stats');
    expect(enemy.shield.value / 1e9).toBeCloseTo(1, 1);
    expect(enemy.overguard.value / 2.5e8).toBeCloseTo(1, 1);
    expect(enemy.armor.value).toBe(2700);
  });

  it('has no weaknesses or faction bonuses until it counts as a faction', () => {
    const bare = burstOf('tigris-prime', []);
    expect(burstOf('tigris-prime', ['primed-cleanse-grineer'])).toBe(bare);
    const grineer = burstOf('tigris-prime', [], 'grineer');
    expect(grineer).toBeGreaterThan(bare);
    expect(burstOf('tigris-prime', ['primed-cleanse-grineer'], 'grineer')).toBeGreaterThan(grineer);
  });
});
