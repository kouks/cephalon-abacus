import type { Library } from '@abacus/data/load/library';
import type { Trigger } from '@abacus/data/schema/condition';
import type { Conditionals, ConditionalState } from '@abacus/data/schema/conditionals';
import { NEVER_MET } from '@abacus/data/schema/neverMet';
import type { HitTrace } from '@abacus/engine';

import { EVOLUTION_WORDS } from './evolutionWords';
import { SHOT_WORDS } from './shotWords';

/** One of a build's conditionals, as the engine lists it in a hit's trace (BIBLE §13). */
export type Switched = NonNullable<HitTrace['switches']>[number];

type Named = Exclude<Trigger, `onStatus:${string}`>;

const TRIGGER_WORDS: Readonly<Record<Named, string>> = {
  always: 'always',
  onKill: 'on kill',
  onHeadshot: 'on headshot',
  onWeakPointHit: 'on weak point hit',
  onWeakPointKill: 'on weak point kill',
  onCrit: 'on crit',
  onPlainHit: 'on a hit that neither crits nor procs',
  onNormalMeleeHit: 'on a normal melee hit',
  onHit: 'on hit',
  onStatus: 'on status',
  onReload: 'on reload',
  onShieldBreak: 'on shield break',
  onDamaged: 'when damaged',
  onMeleeKill: 'on melee kill',
  onTennokaiKill: 'on Tennokai kill',
  onPrimaryKill: 'on primary kill',
  onCompanionHit: 'on companion hit',
  onWallLatch: 'on wall latch',
  onFinisherKill: 'on finisher kill',
  onRoll: 'on roll',
  onAbilityCast: 'on ability cast',
  onOwnShieldBreak: 'when your shields break',
  onWeaponSwap: 'on swapping to it',
  onSecondaryWeakPointKill: 'on secondary weak point kill',
  onEnergyPickup: 'on energy pickup',
  onHealthPickup: 'on health pickup',
  onTransference: 'on melee transference',
  onTauronStrike: 'on Tauron Strike',
  onOperatorKill: 'on Operator or Tauron Strike kill',
  onAltFireHit: 'on alternate fire hit',
  onAltFireKill: 'on a kill with the other fire',
  onHeatKill: 'on kill of an enemy with Heat',
  onOverguardGained: 'on gaining 3,000 Overguard',
  whileOvershields: 'while you have overshields',
  whileEnergyAt90: 'while your energy is 90% or more',
  whileBuffingAllies: 'while buffing allies',
  whileInvisible: 'while invisible',
  whileLifted: 'while the enemy is lifted',
  whileOpenToMercy: 'while the enemy is open to a mercy kill',
  whileThroughShields: 'through shields',
  whileCompanionAttacks: 'while your companion attacks',
  whileSliding: 'while sliding or aim gliding',
  whileAirborne: 'while airborne',
  whileNoEnemyNear: 'while no enemy is within 10 m',
  whileEximus: 'against an Eximus',
  perEnemyAffected: 'for each enemy the ability reaches',
  whileAiming: 'while aiming',
  whileFirstInMagazine: 'on the first shot of a magazine',
  whileLastInMagazine: 'on the last shot of a magazine',
  whileOutsideField: 'shot from outside its field',
  incarnonFormActive: 'in Incarnon form',
  ...SHOT_WORDS,
  ...EVOLUTION_WORDS,
};

/** What a stack counts, where a trigger's stacks are something the player counts (ABA-328). */
const STACK_NOUNS: Partial<Readonly<Record<Named, string>>> = {
  onAbilityCast: 'casts',
  whileBuffingAllies: 'buffs on allies',
  onWeaponSwap: 'combo multipliers spent',
  onCompanionHit: 'companion hits',
  whileThroughShields: 'shields',
  whileCompanionAttacks: 'companion hits a second',
  onEnergyPickup: 'energy orbs',
  onHealthPickup: 'health orbs',
  onTauronStrike: 'enemies hit',
  onOperatorKill: 'kills',
  onHeatKill: 'kills',
};

/** "casts" for a trigger whose stacks are casts; none where they are only stacks. */
export const stackNoun = (trigger: Trigger): string | undefined => STACK_NOUNS[trigger as Named];

const capitalized = (word: string) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`;

/** A trigger in words: "on kill", "on Cold status". */
export const triggerWords = (trigger: Trigger) =>
  trigger.startsWith('onStatus:')
    ? `on ${capitalized(trigger.slice('onStatus:'.length))} status`
    : TRIGGER_WORDS[trigger as Named];

export const isNeverMet = (trigger: Trigger) => NEVER_MET.has(trigger);

const stacksIn = (state: ConditionalState, most: number) => {
  if (state === 'on') return most;
  return state === 'off' ? 0 : Math.min(state.stacks, most);
};

/** What `all` sets a conditional to: none where only a fight builds its stacks (ABA-412). */
const allFor = ({ startsEmpty }: Switched, { all }: Conditionals) =>
  startsEmpty === true ? 'off' : all;

/** The stacks a conditional starts with, as the engine sets them; aiming sets `whileAiming`. */
export const startingStacks = (switched: Switched, settings: Conditionals, isAiming: boolean) => {
  const { source, trigger, maxStacks } = switched;
  if (trigger === 'whileAiming') return isAiming ? maxStacks : 0;
  const override = settings.overrides.find(
    (entry) => entry.sourceId === source.id && entry.trigger === trigger,
  );
  return stacksIn(override?.state ?? allFor(switched, settings), maxStacks);
};

const stateOf = (stacks: number, most: number): ConditionalState => {
  if (stacks >= most) return 'on';
  return stacks <= 0 ? 'off' : { stacks };
};

/** The settings with one conditional starting at `stacks`: no override where `all` says as much. */
export const withStacks = (
  settings: Conditionals,
  switched: Switched,
  stacks: number,
): Conditionals => {
  const { source, trigger, maxStacks } = switched;
  const others = settings.overrides.filter(
    (entry) => entry.sourceId !== source.id || entry.trigger !== trigger,
  );
  const state = stateOf(stacks, maxStacks);
  const isAsAll = state === allFor(switched, settings);
  return {
    all: settings.all,
    overrides: isAsAll ? others : [...others, { sourceId: source.id, trigger, state }],
  };
};

/** Every conditional starting on or off, the ones set by hand cleared. */
export const withAll = (all: Conditionals['all']): Conditionals => ({ all, overrides: [] });

/** Whether the next shot spends a conditional's stacks: Secondary Surge's casts (BIBLE §13). */
export const isSpentIn =
  (library: Library) =>
  ({ source, trigger }: Switched) =>
    (library.modules.get(source.id)?.effects ?? []).some(
      ({ condition }) => condition?.trigger === trigger && condition.stacks?.decay === 'spent',
    );
