import type { Defence } from '@/resolve/defence';
import type { Dealt } from '@/resolve/shown';
import { partLost } from '@/resolve/parts';

import type { EnemyState } from './enemyState';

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

/**
 * The enemy after these hits: a part with health of its own loses what health showed for hits on it,
 * as much of each as it is (BIBLE §11, T-43).
 */
export const partsAfter = (state: EnemyState, hits: readonly Landed[]): EnemyState => {
  if (state.parts === undefined) return state;
  const parts = new Map(state.parts);
  for (const hit of hits) {
    const had = parts.get(hit.part.id);
    if (had !== undefined) parts.set(hit.part.id, Math.max(had - hit.amount * healthLost(hit), 0));
  }
  return { ...state, parts };
};
