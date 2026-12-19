import { expect, it } from 'vitest';

import { procOf } from '@/testing/tick';

import type { EnemyState } from './enemyState';
import { lingering } from './spread';

const stackOf = (status: string, amount: number, endsAt: number) => {
  const { built } = procOf({ status });
  return { amount, duration: 6, endsAt, dot: { seed: 100, built, since: endsAt - 6 } };
};

/** An enemy at 3 s with these stacks: of which status, how much of one, and when each ends. */
const hostOf = (status: string, stacks: readonly (readonly [number, number])[]): EnemyState => ({
  at: 3,
  left: { overguard: 0, shield: 0, health: 0 },
  statuses: new Map([[status, stacks.map(([amount, endsAt]) => stackOf(status, amount, endsAt))]]),
});

const endsOf = (host: EnemyState, status: string) =>
  lingering(host, status, 3)
    .statuses.get(status)
    ?.map(({ endsAt }) => endsAt);

it('a cloud’s stacks last the average of what they had left, by their shares (the wiki’s Gas page)', () => {
  const host = hostOf('gas-cloud', [
    [1, 2.5],
    [1, 6],
    [0.5, 9],
  ]);
  expect(endsOf(host, 'gas-cloud')).toEqual([7, 7]);
});

it('no other status outlives its enemy', () => {
  expect(endsOf(hostOf('tesla-chain', [[1, 6]]), 'tesla-chain')).toEqual([]);
});
