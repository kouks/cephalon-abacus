import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';
import type { Attack } from '@abacus/data/schema/attack';
import type { BodyPart } from '@abacus/data/schema/effect';
import type { EnemyPart } from '@abacus/data/schema/enemy';
import type { Faction } from '@abacus/data/schema/faction';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { TierRaise } from './crit/critTiers';
import type { CritLocation } from './crit/hitCrit';

/** A part of a target: its multiplier, and what it counts as (BIBLE §11). */
export type TargetPart = CritLocation & {
  readonly id: string;
  readonly multiplier: number;
  readonly bodyParts: readonly BodyPart[];
  /** The seconds after its last copy breaks that the enemy dies (BIBLE §11). Absent: it doesn't. */
  readonly selfDestruct?: number;
};

export type Target = {
  readonly id: string;
  readonly name: string;
  /** Absent: nothing is strong or weak against it. */
  readonly faction?: Faction;
  readonly parts: ReadonlyMap<string, TargetPart>;
};

const BODY: TargetPart = { id: 'body', multiplier: 1, bodyParts: [] };

/** Most humanoids: 3x, and a headcrit doubles the crit multiplier. */
const STANDARD_PARTS: Target['parts'] = new Map([
  ['body', BODY],
  ['head', { id: 'head', multiplier: 3, bodyParts: ['head', 'weakPoint'], headcrit: 2 }],
]);

/** No armor, shields, Overguard or faction weaknesses. */
const NEUTRAL_DUMMY: Target = {
  id: 'neutral-dummy',
  name: 'Neutral dummy',
  parts: STANDARD_PARTS,
};

/** Targets that are not in the library. */
const BUILT_IN: ReadonlyMap<string, Target> = new Map([[NEUTRAL_DUMMY.id, NEUTRAL_DUMMY]]);

/** Every hit, white ones too, is of one tier more. */
const PROMOTION: TierRaise = { chance: 1, from: 0 };

const partOf = ({
  id,
  multiplier,
  countsAs = [],
  headcrit,
  promotes,
  health,
}: EnemyPart): TargetPart => ({
  id,
  multiplier,
  bodyParts: countsAs,
  ...(headcrit === undefined ? {} : { headcrit }),
  ...(promotes === undefined ? {} : { raises: [PROMOTION] }),
  ...(health?.selfDestruct === undefined ? {} : { selfDestruct: health.selfDestruct }),
});

/** A target by its id, of its own faction or the one it counts as (the scenario's `enemy.faction`). */
export const findTarget = (
  id: string,
  { enemies, factions }: Library,
  countsAs?: string,
): Target => {
  const enemy = enemies.get(id);
  if (enemy === undefined) return must(BUILT_IN.get(id), `No enemy "${id}"`);
  const factionId = countsAs ?? enemy.faction;
  const faction = must(factions.get(factionId), `No faction "${factionId}"`);
  const parts = new Map(enemy.bodyParts.map((part) => [part.id, partOf(part)]));
  return { id, name: enemy.name, faction, parts };
};

export const bodyOf = ({ parts }: Target): TargetPart => parts.get('body') ?? BODY;

export type AimedPart = { readonly part: TargetPart; readonly share: number };

/** Where the head's share lands when the aim names no part: the head, or what counts as one (a Charger's mouth). */
const headOf = ({ parts }: Target) =>
  parts.get('head') ?? [...parts.values()].find(({ bodyParts }) => bodyParts.includes('head'));

/** The parts hit, with the share of hits on each. A part the target lacks counts as its body. */
export const aimAt = (
  { head, body, weakPoint }: Scenario['aim'],
  target: Target,
): readonly AimedPart[] =>
  [
    {
      part:
        (weakPoint === undefined ? headOf(target) : target.parts.get(weakPoint)) ?? bodyOf(target),
      share: head,
    },
    { part: bodyOf(target), share: body },
  ].filter(({ share }) => share > 0);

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
export const partsHit = (attack: Attack, aiming: Aiming): readonly AimedPart[] =>
  attack.onHeadshot === true
    ? partsAimed(attack, aiming).map((part) => ({ ...part, share: part.share * aiming.aim.head }))
    : partsAimed(attack, aiming);
