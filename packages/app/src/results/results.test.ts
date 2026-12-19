import type { SimulationResult } from '@abacus/engine';
import { expect, it } from 'vitest';

import { simulateNow } from '@/engine/evaluateNow';
import { formatDamage } from '@/format/numbers';
import { GROUP } from '@/testing/group';
import { felarxFight } from '@/testing/fight';
import { library } from '@/testing/library';
import { lancerFight, resultsOf } from '@/testing/results';
import { scenarioOf } from '@/testing/scenario';

import { enemyStatsOf, metricsOf } from './results';
import { enemyStateWords, targetWords } from './targetWords';

const { result, fight } = resultsOf(lancerFight);
const ttk = (simulation?: SimulationResult) => metricsOf({ fight: simulation }).at(-1);
const sum = (values: readonly number[]) => values.reduce((all, value) => all + value, 0);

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

it('gives DPS and DoT DPS over the fight’s length, and the median run’s DPS over many', () => {
  const [dps, dot] = metricsOf({ fight });
  expect(dps?.value).toBe((fight.direct + fight.dot) / fight.lasted);
  expect(dot?.value).toBe(fight.dot / fight.lasted);
  const drawn = resultsOf({ ...lancerFight, mode: 'montecarlo', runs: 20 }).fight;
  const { p10, median, p90 } = drawn.spread?.dps ?? {};
  expect(metricsOf({ fight: drawn })[0]).toMatchObject({
    value: median,
    spread: { p10, p90, runs: 20 },
  });
});

it('gives the DoT of every run over the time of every run, as each run fought alone has it', () => {
  const scenario = { ...felarxFight, runs: 6 };
  const drawn = simulateNow(scenario, library);
  const alone = Array.from({ length: 6 }, (_, run) => simulateNow({ ...scenario, run }, library));
  const dot = sum(alone.map((each) => each.dot)) / sum(alone.map((each) => each.lasted));
  expect(dot).toBeGreaterThan(0);
  expect(Math.abs((metricsOf({ fight: drawn })[1]?.value ?? 0) / dot - 1)).toBeLessThan(1e-9);
});

it('shows a dash and why on every metric before the fight, and while it waits for Run', () => {
  expect(metricsOf({}).map(({ note }) => note)).toEqual(Array(3).fill('Not fought yet'));
  expect(
    metricsOf({ fight, isFightOutOfDate: true }).map(({ value, note }) => [value, note]),
  ).toEqual(Array(3).fill([undefined, 'Waits for Run']));
});

it('names a battle group by its size and formation (ABA-593)', () => {
  const scenario = { ...lancerFight, group: GROUP };
  expect(targetWords(scenario, library)).toBe('18 enemies · Hallway · level 60');
  const placed = { placed: [{ id: 'lancer', x: 0, y: 10 }], targeting: GROUP.targeting };
  expect(targetWords({ ...scenario, group: placed }, library)).toBe('1 enemy · level 60');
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
