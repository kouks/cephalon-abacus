import { describe, expect, it, vi } from 'vitest';

import type { Progress, SimulationResult } from '@abacus/engine';

import { keptFights } from './keptFights';
import type { FightReply } from './protocol';

/** A fight's answer, told apart by its run count. */
const replyOf = (runs: number): FightReply => {
  const result: unknown = { spread: { runs } };
  return { status: 'simulated', result: result as SimulationResult };
};

const fighter = () => {
  const fight = vi.fn((scenario: unknown) =>
    Promise.resolve<FightReply | undefined>(replyOf(Number(scenario))),
  );
  return { fight, kept: keptFights(fight) };
};

describe('keptFights', () => {
  it('fights a scenario once, and answers it again at once, its runs told as done', async () => {
    const { fight, kept } = fighter();
    expect(kept.kept(3)).toBeUndefined();
    const first = await kept.fight(3);
    const heard = vi.fn<Progress>();
    expect(await kept.fight(3, heard)).toBe(first);
    expect(kept.kept(3)).toBe(first);
    expect(heard).toHaveBeenCalledWith(3, 3);
    expect(fight).toHaveBeenCalledOnce();
  });

  it('keeps the 20 used last, dropping the oldest used first', async () => {
    const { fight, kept } = fighter();
    for (let each = 1; each <= 20; each += 1) await kept.fight(each);
    expect(kept.kept(1)).toBeDefined();
    await kept.fight(21);
    expect(kept.kept(1)).toBeDefined();
    expect(kept.kept(2)).toBeUndefined();
    expect(fight).toHaveBeenCalledTimes(21);
  });

  it('keeps no failed or replaced fight', async () => {
    const fight = vi.fn((): Promise<FightReply | undefined> => Promise.resolve(undefined));
    const kept = keptFights(fight);
    await kept.fight(1);
    await kept.fight(1);
    expect(fight).toHaveBeenCalledTimes(2);
  });
});
