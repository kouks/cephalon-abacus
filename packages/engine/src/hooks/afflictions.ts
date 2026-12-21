import type { Proc } from '@abacus/data/schema/status';

import type { AddedHit, Carried, HitsContext } from './registry';

/** The stacks each hit adds to each status on the enemy, at max rank (the wiki's Melee Afflictions page). */
const STACKS = 6;

/** What knocks an enemy down or flings it: a heavy attack's or a slam's forced status. */
const FLUNG: ReadonlySet<string> = new Set(['knockdown', 'ragdoll', 'lifted']);

type OnEnemy = ReadonlyMap<string, Carried>;

/** How likely a hit inflicts one of these statuses. */
const likelyOf = (procs: readonly Proc[], statuses: ReadonlySet<string>) =>
  Math.max(
    0,
    ...procs.filter(({ status }) => statuses.has(status)).map(({ count }) => Math.min(count, 1)),
  );

/** One hit: the mean damage of each status's stacks, added up, and more stacks of each. */
const hitOn = (on: OnEnemy, stacks: number, likely: number): AddedHit => {
  const there = [...on].filter(([status, each]) => each.stacks > 0 && !FLUNG.has(status));
  return {
    likely,
    dealt: new Map(there.map(([status, each]) => [status, Math.min(each.stacks, 1) * each.dealt])),
    procs: there.map(([status, each]) => ({ status, count: stacks * Math.min(each.stacks, 1) })),
  };
};

/** The statuses once a hit's stacks have joined them, which the next hit's means count. */
const joinedBy = (on: OnEnemy, { dealt, procs }: AddedHit, seeded: HitsContext['seeded']) => {
  const damage = [...dealt.values()].reduce((sum, each) => sum + each, 0);
  const added = procs.map(({ status, count }): readonly [string, Carried] => {
    const before = on.get(status) ?? { stacks: 0, dealt: 0 };
    const stacks = before.stacks + count;
    const all = before.stacks * before.dealt + count * seeded(status, damage);
    return [status, { stacks, dealt: all / stacks }];
  });
  return new Map([...on, ...added]);
};

/**
 * Melee Afflictions (BIBLE §13, T-119, T-139, ABA-560): a melee hit that knocks the enemy down,
 * ragdolls or lifts it brings an extra hit, which deals the mean damage of the hits behind each
 * status's stacks, added up over the statuses, and inflicts 6 more stacks of each. A hit that lifts
 * brings two, the second finding the first's stacks (its page's bug, "12 stacks instead of 6"). In
 * expected value, each as likely as the hit flings the enemy, and each status as likely as it is there.
 */
export const afflictions = (
  { on, share, seeded, assumptions }: HitsContext,
  procs: readonly Proc[],
): readonly AddedHit[] => {
  const stacks = STACKS * share;
  const first = hitOn(on, stacks, likelyOf(procs, FLUNG));
  if (first.likely === 0 || first.procs.length === 0) return [];
  const lifted = likelyOf(procs, new Set(['lifted']));
  if (lifted === 0 || !assumptions.afflictionsTwiceOnLifted) return [first];
  return [first, hitOn(joinedBy(on, first, seeded), stacks, lifted)];
};
