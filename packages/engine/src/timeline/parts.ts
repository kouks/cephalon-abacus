import type { Defence } from '@/resolve/defence';
import type { PartsLeft } from '@/resolve/parts';
import { partLost } from '@/resolve/parts';
import type { Dealt } from '@/resolve/shown';
import type { Target } from '@/resolve/target';

import type { EnemyState } from './enemyState';
import type { TimelineEvent } from './events';

/** The defence with what the enemy's parts have left now, as the fight has it. */
export const partsNow = (defence: Defence, { parts }: EnemyState): Defence =>
  parts === undefined ? defence : { ...defence, parts };

type Landed = {
  readonly part: { readonly id: string };
  readonly amount: number;
  readonly dealt: readonly { readonly chance: number; readonly dealt: readonly Dealt[] }[];
};

const healthLost = ({ dealt }: Landed) =>
  dealt.reduce((sum, { chance, dealt: layers }) => sum + chance * partLost(layers), 0);

/** The copies after one loses this much: the first with any left, which takes no more than it has. */
const worn = (copies: readonly number[], lost: number) => {
  const index = copies.findIndex((left) => left > 0);
  return index < 0
    ? copies
    : copies.map((left, at) => (at === index ? Math.max(left - lost, 0) : left));
};

/**
 * The enemy after these hits: a part with health of its own loses what health showed for hits on it,
 * as much of each as it is, on the first of its copies left (BIBLE §11, T-43).
 */
export const partsAfter = (state: EnemyState, hits: readonly Landed[]): EnemyState => {
  if (state.parts === undefined) return state;
  const parts = new Map(state.parts);
  for (const hit of hits) {
    const had = parts.get(hit.part.id);
    if (had !== undefined) parts.set(hit.part.id, worn(had, hit.amount * healthLost(hit)));
  }
  return { ...state, parts };
};

const isBroken = (copies: readonly number[] | undefined) =>
  copies?.every((left) => left <= 0) === true;

/**
 * The enemy's death, where these hits broke the last copy of a part that destroys it: a Rogue
 * Culverin "will enter a three-second self-destruct sequence" once both canisters are gone (the
 * wiki's Rogue Culverin page).
 */
export const selfDestructOf = (
  before: PartsLeft | undefined,
  after: PartsLeft | undefined,
  { target, at }: { readonly target: Target; readonly at: number },
): readonly TimelineEvent[] =>
  [...target.parts.values()].flatMap(({ id, selfDestruct }) =>
    selfDestruct !== undefined && !isBroken(before?.get(id)) && isBroken(after?.get(id))
      ? [{ kind: 'enemyDeath', at: at + selfDestruct } as const]
      : [],
  );
