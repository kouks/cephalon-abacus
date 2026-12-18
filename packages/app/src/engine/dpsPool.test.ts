import { describe, expect, it } from 'vitest';

import { type DpsFighter, dpsPool } from './dpsPool';
import type { DpsReply } from './protocol';

/** A Worker whose fights land when the test says: each scenario is its DPS, as a number. */
const workerOf = () => {
  const asked: number[] = [];
  const pending: (() => void)[] = [];
  const fighter: DpsFighter = (scenario) =>
    new Promise<DpsReply>((resolve) => {
      asked.push(Number(scenario));
      const totals = { direct: Number(scenario), dot: 0, lasted: 1 };
      pending.push(() => {
        resolve(
          Number(scenario) < 0 ? { status: 'failed', message: 'no' } : { status: 'fought', totals },
        );
      });
    });
  const land = async () => {
    pending.shift()?.();
    await Promise.resolve();
    await Promise.resolve();
  };
  return { fighter, asked, land };
};

const directs = (replies: readonly DpsReply[] | undefined) =>
  replies?.map((reply) => (reply.status === 'fought' ? reply.totals.direct : reply.status));

describe('dpsPool', () => {
  it('spreads a list’s fights across the Workers, each taking the next as it finishes one', async () => {
    const [a, b] = [workerOf(), workerOf()];
    const fight = dpsPool(() => [a.fighter, b.fighter]);
    const replies = fight([1, 2, 3, 4]);
    expect([a.asked, b.asked]).toEqual([[1], [2]]);
    await b.land();
    expect(b.asked).toEqual([2, 3]);
    await a.land();
    await b.land();
    await a.land();
    expect([a.asked, b.asked]).toEqual([
      [1, 4],
      [2, 3],
    ]);
    expect(directs(await replies)).toEqual([1, 2, 3, 4]);
  });

  it('drops an older list for a newer, whose fights each Worker takes once its own is in', async () => {
    const [a, b] = [workerOf(), workerOf()];
    const fight = dpsPool(() => [a.fighter, b.fighter]);
    const older = fight([1, 2, 3]);
    const newer = fight([5, 6]);
    expect(await older).toBeUndefined();
    await a.land();
    await b.land();
    expect([a.asked, b.asked]).toEqual([
      [1, 5],
      [2, 6],
    ]);
    await a.land();
    await b.land();
    expect(directs(await newer)).toEqual([5, 6]);
  });

  it('ends a list at its first problem, and gives nothing to fight back at once', async () => {
    const a = workerOf();
    const fight = dpsPool(() => [a.fighter]);
    const replies = fight([-1, 2]);
    await a.land();
    expect(directs(await replies)).toEqual(['failed']);
    expect(a.asked).toEqual([-1]);
    expect(await fight([])).toEqual([]);
  });
});
