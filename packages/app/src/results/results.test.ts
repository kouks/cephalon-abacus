import type { SimulationResult } from '@abacus/engine';
import { expect, it } from 'vitest';

import { GUN_WORDS } from '@/format/attackWords';
import { formatDamage } from '@/format/numbers';
import { library } from '@/testing/library';
import { lancerFight, resultsOf } from '@/testing/results';
import { scenarioOf } from '@/testing/scenario';

import { enemyStateWords, enemyStatsOf, metricsOf, targetWords } from './results';

const { result, fight } = resultsOf(lancerFight);
const ttk = (simulation?: SimulationResult) =>
  metricsOf(result, { fight: simulation, words: GUN_WORDS }).at(-1);

it('says what is on the enemy in words, and nothing of the aim', () => {
  const enemy = { ...lancerFight.enemy, broken: ['shield' as const] };
  expect(enemyStateWords(enemy, (id) => `[${id}]`)).toEqual(['[virus] 4', 'Shield broken']);
});

it('says the enemy’s stats at its level, as the engine gives them, but those it has none of', () => {
  // A Lancer has no shields.
  const { health, armor } = result.enemy ?? {};
  expect(enemyStatsOf(result.enemy)).toEqual([
    { label: 'Health', value: formatDamage(health?.value ?? 0) },
    { label: 'Armor', value: formatDamage(armor?.value ?? 0) },
  ]);
  expect(enemyStatsOf(undefined)).toEqual([]);
  expect(enemyStatsOf(result.enemy, result.effectiveHealth).at(-1)).toEqual({
    label: 'EHP',
    value: formatDamage(result.effectiveHealth ?? 0),
    isEffective: true,
  });
});

it('gives a time to kill only once fought, and the median and kills over many runs', () => {
  expect(ttk()?.value).toBeUndefined();
  expect(ttk(fight)?.value).toBe(fight.timeToKill);
  const drawn = resultsOf({ ...lancerFight, mode: 'montecarlo', runs: 20 }).fight;
  expect(ttk(drawn)).toMatchObject({ value: drawn.spread?.timeToKill.median, note: '100% kill' });
});

it('names the target after the faction it counts as, where that is not its own', () => {
  const clem = scenarioOf({ weaponId: 'felarx' });
  const at = (faction?: string) =>
    targetWords(
      {
        ...clem,
        enemy: {
          id: 'clem',
          level: 9999,
          steelPath: false,
          modifiers: [],
          ...(faction !== undefined && { faction }),
        },
      },
      library,
    );
  expect(at('grineer')).toBe('Grineer Clem · level 9,999');
  expect(at()).toBe('Clem · level 9,999');
  expect(at(library.enemies.get('clem')?.faction)).toBe('Clem · level 9,999');
});
