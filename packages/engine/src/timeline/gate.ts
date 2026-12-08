import type { LayersLeft } from '@/resolve/applyHit';
import type { Defence } from '@/resolve/defence';
import { layerLeft } from '@/resolve/defence';

import { facingNow } from './adapt';
import { partsNow } from './parts';
import type { EnemyState } from './enemyState';

/** How long the shield gate's window lasts once shields break, in seconds (BIBLE §10). */
export const GATE_WINDOW = 0.1;

/** The shield gate's window: when it shuts, and in expected value how likely it is open. */
export type Gate = { readonly until: number; readonly share: number };

/** How likely the gate's window is open at the state's time: 0 once it has shut. */
export const gateShare = ({ gate, at }: Pick<EnemyState, 'gate' | 'at'>): number =>
  gate !== undefined && at < gate.until ? gate.share : 0;

/**
 * The enemy once a hit or tick broke its shields, as likely as it did: the window opens for 0.1 s.
 * One already open stays as likely, and in expected value lasts as long as the new one.
 */
export const opened = (state: EnemyState, share: number): EnemyState => {
  if (share <= 0) return state;
  const gate = { until: state.at + GATE_WINDOW, share: Math.min(gateShare(state) + share, 1) };
  return { ...state, gate };
};

/** One way a hit or tick finds the enemy, and how likely it is: with the window open, or not. */
export type Branch = { readonly weight: number; readonly defence: Defence };

const meeting = (defence: Defence, left: LayersLeft, gated: boolean): Defence => ({
  ...defence,
  left,
  layer: layerLeft(left),
  gated,
});

/**
 * The ways a hit or tick finds the enemy (BIBLE §10, T-49). With the window open, it meets its
 * shields at none and the gate. With it shut, it meets the shields that are left where it is shut:
 * in expected value, those the enemy has left over how likely it is shut, as the window's share has
 * none. Everything else is the enemy's, as it is.
 */
export const branchesOf = (state: EnemyState, facing: Defence): readonly Branch[] => {
  const defence = partsNow(facingNow(facing, state), state);
  const open = gateShare(state);
  const gated = { weight: open, defence: meeting(defence, { ...state.left, shield: 0 }, true) };
  if (open >= 1) return [gated];
  const left = { ...state.left, shield: state.left.shield / (1 - open) };
  const shut = { weight: 1 - open, defence: meeting(defence, left, false) };
  return open > 0 ? [gated, shut] : [shut];
};
