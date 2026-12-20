import { expect, it } from 'vitest';

import { evaluateNow, simulateNow } from '@/engine/evaluateNow';
import { felarxFight } from '@/testing/fight';
import { library } from '@/testing/library';
import { clemFight, clemRuns, felarxRuns } from '@/testing/runs';

import { bareOf, besideBare } from './bareFight';

const simulated = (result: typeof felarxRuns) => ({ status: 'simulated', result }) as const;

it('takes every module off, and leaves the weapon, its firing mode, the target and the run', () => {
  const attackId = library.weapons.get('felarx')?.attacks.at(-1)?.id ?? '';
  const built = { ...felarxFight, build: { ...felarxFight.build, attackId } };
  expect(built.build.modules).not.toHaveLength(0);
  const bare = bareOf(built);
  expect(bare.build.modules).toEqual([]);
  expect(bare.build.attackId).toBe(attackId);
  expect({ ...bare, build: built.build }).toEqual(built);
  expect(() => evaluateNow(bare, library)).not.toThrow();
});

it('words each headline as the results do, and says why there is no time', () => {
  const rows = besideBare([simulated(felarxRuns), simulated(clemRuns)], felarxFight);
  expect(rows.map(({ label }) => label)).toEqual(['DPS', 'Time to kill']);
  expect(rows[0]?.yours).toMatch(/^[\d,]+$/);
  expect(rows[1]?.yours).toMatch(/^[\d.]+ s$/);
  expect(rows[1]?.bare).toBe(`None in ${String(clemFight.duration)} s`);
  // One fight is the enemy's that lived, not none of many.
  const lived = simulateNow({ ...clemFight, mode: 'expected' }, library);
  expect(besideBare([simulated(lived)], felarxFight)[1]?.yours).toMatch(/^Lives [\d.]+ s$/);
});

it('says it is running until a fight is in, and has a dash for one that failed', () => {
  const failed = { status: 'failed', message: 'Out of memory' } as const;
  const [dps, kill] = besideBare([failed], felarxFight);
  expect([dps?.yours, kill?.yours]).toEqual(['—', '—']);
  expect([dps?.bare, kill?.bare]).toEqual(['Running', 'Running']);
});
