import type { Attack } from '@abacus/data/schema/attack';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { BuiltAttack } from '@/build/buildAttack';
import { totalIn } from '@/build/stats/moddedStat';

import { aimAt, type AimedPart, bodyOf, type Target } from './target';

/** A direct hit that can't headshot lands on the body, but where aimed at a head it takes headshot bonuses (T-92). */
const unaimed = (target: Target, { part, share }: AimedPart): AimedPart => ({
  part: part.bodyParts.includes('head')
    ? { ...bodyOf(target), bodyParts: ['head'] }
    : bodyOf(target),
  share,
});

type Aiming = {
  readonly aim: Scenario['aim'];
  readonly target: Target;
  /** The attack built for a part that counts as a head. */
  readonly onHead: () => BuiltAttack;
};

/**
 * How many of the explosions aimed at a head take headshot bonuses (ABA-605): 11 of T-102's 22, with a
 * Laetum's Caput Mortuum. 13 of 15 did off a wall just above the head, so it may go by the part nearest
 * the explosion, which the engine doesn't place.
 */
const NEAR_HEAD = 0.5;

const raisedOnHead = ({ totals, assumptions }: BuiltAttack) =>
  totalIn(totals, 'headshot.damage').contributions.length > 0 && assumptions.explosionsNearHead;

/**
 * An explosion hits the body, wherever it is aimed, but some of those aimed at a head take headshot
 * bonuses, where the build has one. A cloud or a pool, which hits again where it lies, takes none.
 */
const exploded = ({ repeats }: Attack, { aim, target, onHead }: Aiming): readonly AimedPart[] => {
  const body = bodyOf(target);
  const near = aimAt(aim, target)
    .filter(({ part }) => part.bodyParts.includes('head'))
    .reduce((sum, { share }) => sum + NEAR_HEAD * share, 0);
  if (near === 0 || repeats !== undefined || !raisedOnHead(onHead())) {
    return [{ part: body, share: 1 }];
  }
  return [
    { part: { ...body, bodyParts: ['head'] }, share: near },
    { part: body, share: 1 - near },
  ];
};

/** The parts an attack hits, as often as the aim says, whatever sets it off. */
const partsAimed = (attack: Attack, aiming: Aiming): readonly AimedPart[] => {
  const { flags = [] } = attack;
  const { aim, target } = aiming;
  if (flags.includes('canHeadshot')) return aimAt(aim, target);
  if (flags.includes('isAoE')) return exploded(attack, aiming);
  return aimAt(aim, target).map((aimed) => unaimed(target, aimed));
};

/** The aim of a shot that hit a head: all of it there. */
const onHeads = ({ aim, ...rest }: Aiming): Aiming => ({
  ...rest,
  aim: { ...aim, head: 1, body: 0 },
});

/**
 * The parts an attack hits, and how often: one that only a headshot sets off goes off as often as
 * the aim's head share, and its shares add up to that (Zymos's explosion, ABA-458).
 */
const partsStruck = (attack: Attack, aiming: Aiming): readonly AimedPart[] =>
  attack.onHeadshot === true
    ? partsAimed(attack, onHeads(aiming)).map((part) => ({
        ...part,
        share: part.share * aiming.aim.head,
      }))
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
