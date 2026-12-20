import type { Scenario } from '@abacus/data/schema/scenario';
import type { ComboInput } from '@abacus/data/schema/stance';

import { patchedBuild } from '@/combat/combat';

import {
  type MeleeContext,
  namedStancesOf,
  slottedOf,
  type Stances,
  stancelessOf,
} from './meleeSetup';

type Build = Scenario['build'];

/**
 * The stance to write: a named one, or else the class's own combos (Pavel, 2026-12-14). It stays in
 * its slot whatever is swung, and names a combo only with the normal attack (ABA-374): the one
 * swung before, where it has it, or else its first.
 */
const stanceFor = (
  id: string | undefined,
  asked: ComboInput | undefined,
  { context, isNormal }: { readonly context: Stances; readonly isNormal: boolean },
): Build['stance'] => {
  const stance = namedStancesOf(context).find((each) => each.id === id) ?? stancelessOf(context);
  if (stance === undefined) return undefined;
  const inputs = stance.combos.map(({ input }) => input);
  const combo = asked !== undefined && inputs.includes(asked) ? asked : inputs[0];
  return isNormal && combo !== undefined ? { id: stance.id, combo } : { id: stance.id };
};

const isNormalMode = (attackId: string | undefined, { modes }: Pick<MeleeContext, 'modes'>) =>
  attackId === undefined || attackId === modes[0]?.attackId;

const isHeavyMode = (attackId: string, { weapon }: MeleeContext) =>
  weapon.attacks.some(({ id, flags }) => id === attackId && flags?.includes('heavy'));

/** A new melee build's stance: the class's own combos, swinging its first (ABA-383). */
export const startingStance = (context: Stances): Build['stance'] =>
  stanceFor(undefined, undefined, { context, isNormal: true });

/** The build with a named stance in its slot, or none: the class's own combos. */
export const withStance = (
  build: Build,
  id: string | undefined,
  context: Omit<MeleeContext, 'hasTennokai'>,
) =>
  patchedBuild(build, {
    stance: stanceFor(id, build.stance?.combo, {
      context,
      isNormal: isNormalMode(build.attackId, context),
    }),
  });

/**
 * The build swinging another firing mode: its stance stays, with a combo only for the normal attack,
 * and a heavy attack or heavy slam drops the heavy rules, as it does no heavy attack of its own.
 */
export const withAttack = (build: Build, attackId: string, context: MeleeContext) => {
  const isHeavy = isHeavyMode(attackId, context);
  return patchedBuild(build, {
    attackId,
    stance: stanceFor(slottedOf(build, context)?.id, build.stance?.combo, {
      context,
      isNormal: isNormalMode(attackId, context),
    }),
    heavyAt: isHeavy ? undefined : build.heavyAt,
    heavyOnOpportunity: isHeavy ? undefined : build.heavyOnOpportunity,
  });
};

/** The build swinging another of its stance's combos. */
export const withCombo = (build: Build, combo: ComboInput) =>
  build.stance === undefined ? build : patchedBuild(build, { stance: { ...build.stance, combo } });
