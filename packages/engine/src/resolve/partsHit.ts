import type { Attack } from '@abacus/data/schema/attack';
import type { Scenario } from '@abacus/data/schema/scenario';

import { aimAt, type AimedPart, bodyOf, type Target } from './target';

/** A direct hit that can't headshot lands on the body, but where aimed at a head it takes headshot bonuses (T-92). */
const unaimed = (target: Target, { part, share }: AimedPart): AimedPart => ({
  part: part.bodyParts.includes('head')
    ? { ...bodyOf(target), bodyParts: ['head'] }
    : bodyOf(target),
  share,
});

type Aiming = { readonly aim: Scenario['aim']; readonly target: Target };

/** The parts an attack hits: AoE that can't headshot hits the body, wherever it is aimed. */
const partsAimed = ({ flags = [] }: Attack, { aim, target }: Aiming): readonly AimedPart[] => {
  if (flags.includes('canHeadshot')) return aimAt(aim, target);
  if (flags.includes('isAoE')) return [{ part: bodyOf(target), share: 1 }];
  return aimAt(aim, target).map((aimed) => unaimed(target, aimed));
};

/**
 * The parts an attack hits, and how often: one that only a headshot sets off goes off as often as
 * the aim's head share, and its shares add up to that (Zymos's explosion, ABA-458).
 */
const partsStruck = (attack: Attack, aiming: Aiming): readonly AimedPart[] =>
  attack.onHeadshot === true
    ? partsAimed(attack, aiming).map((part) => ({ ...part, share: part.share * aiming.aim.head }))
    : partsAimed(attack, aiming);

/**
 * Where an attack's shots land (BIBLE §18): on the parts they hit, and as often as the aim misses,
 * `missBy` metres off the body, or out of reach of everyone without it. One that only a headshot sets
 * off doesn't go off on a miss. With no share that misses, every shot lands `missBy` off.
 * shortcut: a shot and the explosion it sets off miss apart from each other in a Monte Carlo run,
 * right on average; draw them as one if a run's shot by shot view needs it.
 */
export const partsHit = (attack: Attack, aiming: Aiming): readonly AimedPart[] => {
  const struck = partsStruck(attack, aiming);
  const { miss, missBy = 0 } = aiming.aim;
  if (miss === undefined) return missBy > 0 ? struck.map((part) => ({ ...part, missBy })) : struck;
  const missed = {
    part: bodyOf(aiming.target),
    share: attack.onHeadshot === true ? 0 : miss,
    missBy: missBy > 0 ? missBy : Infinity,
  };
  return [...struck.map((part) => ({ ...part, share: part.share * (1 - miss) })), missed].filter(
    ({ share }) => share > 0,
  );
};
