import type { SimulationResult } from '@abacus/engine';
import { expect, it } from 'vitest';

import { lancerFight, resultsOf } from '@/testing/results';

import { effortWords, metricsOf } from './results';

const { result, fight } = resultsOf(lancerFight);
const ttk = (simulation?: SimulationResult) => metricsOf(result, simulation).at(-1);

it('says the effort in words', () => {
  const words = effortWords(
    { ...lancerFight, aim: { head: 0.6, body: 0.4, missBy: 2 } },
    (id) => `[${id}]`,
  );
  expect(words).toEqual(['Head 60%', '10 m', 'Misses by 2 m', '[virus] 4']);
});

it('gives a time to kill only once fought, and the median and kills over many runs', () => {
  expect(ttk()?.value).toBeUndefined();
  expect(ttk(fight)?.value).toBe(fight.timeToKill);
  const drawn = resultsOf({ ...lancerFight, mode: 'montecarlo', runs: 20 }).fight;
  expect(ttk(drawn)).toMatchObject({ value: drawn.spread?.timeToKill.median, note: '100% kill' });
});
