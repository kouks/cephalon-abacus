import type { Attack } from '@abacus/data/schema/attack';
import type { Proc } from '@abacus/data/schema/status';

import type { Assumptions } from '@/assumptions';

import { afflictions } from './afflictions';
import { archonContinuity } from './archonContinuity';
import { archonVitality } from './archonVitality';
import { hunterMunitions } from './critProcs';
import { debilitate } from './debilitate';
import { encumber } from './encumber';
import { harmony } from './harmony';
import { onImpact, pointAttraction } from './impactProcs';
import { irradiate } from './irradiate';
import { kohmSpool } from './kohmSpool';
import { amanataPressure, meleeScourge } from './randomStatus';

/** What a hook reads of where an attack is fired. */
export type AttackContext = {
  /** Which shot it is since the reload, from 0. Absent: settled, as the closed form counts it. */
  readonly shot?: number;
};

/** What a hook reads of the enemy a hit's procs land on. */
export type ProcContext = {
  /** The stacks of each status on the enemy as the hit finds it: shares in expected value. */
  readonly stacks: ReadonlyMap<string, number>;
  /** Each combined status's base statuses: Corrosive's corrosion is tesla-chain and poison. */
  readonly basesOf: ReadonlyMap<string, readonly string[]>;
  /** The pellets of the hit's shot: its multishot. */
  readonly pellets: number;
  /** The attack's modded fire rate. */
  readonly fireRate: number;
  /** The combo multiplier the hit is at. Absent: not a melee weapon's. */
  readonly combo?: number;
  /** Whether the hit is on a weak point. */
  readonly weakPoint: boolean;
  /** The attack's tags, its weapon's among them: `POWER_WEAPON` for an exalted weapon's. */
  readonly attackTags: ReadonlySet<string>;
  /** The hook's module's rank, as a share of its most: 1 at max rank, and for the weapon's own. */
  readonly share: number;
  readonly assumptions: Assumptions;
};

/**
 * Procs a hook adds: one of `among`, `count` times (a share in expected value), as the roller picks,
 * and `each` of them every time it does, each picked apart (Melee Scourge's 7). Absent: one.
 * `onExtraHit`: they come on a 0-damage extra hit, whose DoTs count faction once more (the wiki's
 * Extra Hit page, T-110).
 */
export type AddedProcs = {
  readonly among: readonly string[];
  readonly count: number;
  readonly each?: number;
  readonly onExtraHit?: true;
};

/** A status's stacks on the enemy: how many, and the mean of what the hits behind them dealt. */
export type Carried = { readonly stacks: number; readonly dealt: number };

/** What a hook that adds hits reads: the statuses on the enemy as the hit left them, its procs among them. */
export type HitsContext = Pick<ProcContext, 'share' | 'assumptions'> & {
  readonly on: ReadonlyMap<string, Carried>;
  /** What a stack of a status counts for once an added hit of this damage has inflicted it. */
  readonly seeded: (status: string, damage: number) => number;
};

/** An extra hit a hook adds: how likely, what it deals for each status, and the stacks it forces. */
export type AddedHit = {
  readonly likely: number;
  readonly dealt: ReadonlyMap<string, number>;
  readonly procs: readonly Proc[];
};

/** What a hook that spreads a hit reads: the stacks on the enemy hit, and its module's rank share. */
export type SpreadContext = Pick<ProcContext, 'stacks' | 'share'>;

/**
 * A hit spreading to the other enemies within `reach` metres, at `share` of it, as likely as
 * `likely`: a share in expected value (BIBLE §18).
 */
export type SpreadHit = { readonly share: number; readonly reach: number; readonly likely: number };

/** What a hook whose procs come after the others' reads besides: what `addProcs` hooks added. */
export type LaterContext = ProcContext & { readonly added: ReadonlyMap<string, number> };

/**
 * A mechanic effects can't express (BIBLE §14). It reads a context and returns changes, never
 * mutating either: `patchAttack` gives the attack a shot fires in place of the weapon's, and
 * `addProcs` the procs a hit adds to those it rolled, `addLaterProcs` those it adds after the others',
 * and `addCritProcs` those it adds then if it crits, as likely as it crits and of its crit tiers alone.
 * `addHits` gives the extra hits a hit brings, of what is on the enemy once it has landed.
 * `spreadHit` gives what of a shot's hits reach the other enemies around its target, in a group fight.
 * `collapses` names the statuses whose ticks still to come a hit lands at once, ending their stacks.
 */
export type Hook = {
  readonly patchAttack?: (context: AttackContext, attack: Attack) => Attack;
  readonly addProcs?: (context: ProcContext, procs: readonly Proc[]) => readonly AddedProcs[];
  readonly addLaterProcs?: (context: LaterContext, procs: readonly Proc[]) => readonly AddedProcs[];
  readonly addCritProcs?: (context: LaterContext, procs: readonly Proc[]) => readonly AddedProcs[];
  readonly addHits?: (context: HitsContext, procs: readonly Proc[]) => readonly AddedHit[];
  readonly spreadHit?: (context: SpreadContext) => SpreadHit | undefined;
  readonly collapses?: (context: Pick<ProcContext, 'attackTags'>) => readonly string[];
};

/** Every hook, by the id weapons and modules name it by. */
export const HOOKS: ReadonlyMap<string, Hook> = new Map<string, Hook>([
  ['weapon.kohm.spool', { patchAttack: kohmSpool }],
  ['weapon.harmony.collapse', { collapses: harmony }],
  ['arcane.primary-debilitate', { addProcs: debilitate }],
  ['arcane.secondary-encumber', { addProcs: encumber }],
  ['arcane.melee-afflictions', { addHits: afflictions }],
  ['mod.internal-bleeding', { addProcs: onImpact('bleed') }],
  ['mod.hemorrhage', { addProcs: onImpact('bleed') }],
  ['mod.magnetic-welt', { addProcs: onImpact('disrupt') }],
  ['mod.point-attraction', { addProcs: pointAttraction }],
  ['mod.hunter-munitions', { addCritProcs: hunterMunitions }],
  ['mod.archon-vitality', { addProcs: archonVitality }],
  ['mod.archon-continuity', { addLaterProcs: archonContinuity }],
  ['mod.amanata-pressure', { addProcs: amanataPressure }],
  ['arcane.melee-scourge', { addProcs: meleeScourge }],
  ['arcane.secondary-irradiate', { spreadHit: irradiate }],
]);
