import { carriedBy } from '@abacus/data/load/carries';
import type { Library } from '@abacus/data/load/library';
import type { Module } from '@abacus/data/schema/module';
import type { Effect } from '@abacus/data/schema/effect';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { buffsOn } from './buffsOn';
import { collect, NONE } from './collect';
import { checkElements } from './composition/checkElements';
import { collectConverts, formConverts } from './converts';
import { findWeapon, withEvolutions } from './incarnon';
import { procsBrought } from './inflicts';
import { findConditionals } from './conditionals';
import { collectExplosions } from './deathExplosions';
import type { Equipped } from './equip';
import { equip } from './equip';
import { applyLocks } from './locks';
import { markMeleeOnly } from './meleeOnly';
import { reloadsOf } from './refills';
import { moduleEffectsOf } from './moduleEffects';
import { collectSpawns } from './spawns';
import type { Collected, CollectedEffect, Warning } from './types';
import type { Assumptions } from '@/assumptions';
import { unknownHooks } from '@/hooks/patchAttack';
import { DEFAULT_ASSUMPTIONS } from '@/assumptions';

type Exalting = Pick<Assumptions, 'exaltedScalesWithStrength'>;
type Assumed = Exalting & Pick<Assumptions, 'outsideFieldTriples'>;

/**
 * An exalted weapon deals × its warframe's ability strength, if `exaltedScalesWithStrength` (T-82):
 * a multiplier of its own, which Accumulating Whipclaw's stacks add to (its page, ABA-543).
 */
const exaltedOf = (
  { scalesWithAbilityStrength }: Weapon,
  strength: number,
  { exaltedScalesWithStrength }: Exalting,
): readonly Effect[] =>
  scalesWithAbilityStrength === true && exaltedScalesWithStrength
    ? [{ bucket: 'damage.multiplier.exalted', op: 'STACKING_MULTIPLY', value: strength - 1 }]
    : [];

/**
 * The bonuses of the zoom level the scenario aims at, the first unless it names one (BIBLE §11,
 * ABA-55), or a warning of one the weapon lacks.
 */
const zoomOf = ({ aiming = false }: Scenario['build'], { zoomLevels = [] }: Weapon) => {
  if (aiming === false) return { effects: [], warnings: [] };
  if (aiming === true) return { effects: zoomLevels[0]?.effects ?? [], warnings: [] };
  const level = zoomLevels.find(({ zoom }) => zoom === aiming);
  if (level === undefined)
    return { effects: [], warnings: [{ code: 'unknownZoom', zoom: aiming } as const] };
  return { effects: level.effects, warnings: [] };
};

/**
 * A bullet from outside a field takes the field's own bonus for it, if `outsideFieldTriples`; else the
 * field steers it to the head, where the scenario aims (T-129). The flag is read only where it applies.
 */
const isKept = (effect: CollectedEffect, assumptions: Assumed) =>
  effect.condition?.trigger !== 'whileOutsideField' || assumptions.outsideFieldTriples;

/** The weapon's passives and its zoom level's bonuses, scaled by strength where they say so (ABA-435). */
const ownEffectsOf = (weapon: Weapon, zoom: readonly Effect[], strength: number) => {
  const effects = [...(weapon.innatePassives ?? []), ...zoom];
  return markMeleeOnly(collect(weapon, effects, { share: 1, strength }), [weapon.slot]);
};

/** The build's modules, and the mission's modifiers that its enemy can carry (ABA-595). */
const equippedIn = ({ build, enemy }: Scenario, library: Library, weapon: Weapon) => {
  const { modules, instances } = withEvolutions(build, weapon, library);
  const { abilityStrength: strength = 1, abilityRange: range = 1 } = build;
  return equip([...instances, ...carriedBy(enemy, library)], { modules, strength, range });
};

type Checked = {
  readonly weapon: Weapon;
  readonly equipped: readonly Equipped[];
  readonly effects: Collected['effects'];
};

/** What the build can't do as written: elements that won't combine, and hooks nobody wrote. */
const checksOf = (build: Scenario['build'], { weapon, equipped, effects }: Checked) => [
  ...checkElements(build, weapon, effects),
  ...unknownHooks([
    ...(weapon.perkHooks ?? []),
    ...equipped.flatMap(({ module }) => module.hooks ?? []),
  ]).map((hookId): Warning => ({ code: 'unknownHook', hookId })),
];

/** The build's conditionals, an Incarnon evolution's off at the start (BIBLE §13, §14). */
const switchesOf = (
  build: Scenario['build'],
  effects: readonly CollectedEffect[],
  locking: readonly Module[],
) =>
  findConditionals(effects, {
    settings: build.conditionals,
    isAiming: (build.aiming ?? false) !== false,
    offAtStart: new Set(locking.filter(({ kind }) => kind === 'evolution').map(({ id }) => id)),
  });

/**
 * The effects of everything in the scenario: the weapon's passives and zoom level, the build's
 * modules and the mission's modifiers, in that order, then the bonuses of the sets they are pieces
 * of (BIBLE §5, §13), and the extra hits and status stacks the modules give. It scales them by rank,
 * and by ability strength where they say so, the weapon's own too (the Regulators', ABA-435), leaves
 * out modules that exclude each other and effects on locked buckets, and lists the build's
 * conditionals.
 */
export const collectEffects = (
  scenario: Scenario,
  library: Library,
  assumptions: Assumed = DEFAULT_ASSUMPTIONS,
): Collected => {
  const { build, enemy } = scenario;
  const weapon = findWeapon(library, build);
  const strength = build.abilityStrength ?? 1;
  const { equipped, warnings } = equippedIn(scenario, library, weapon);
  const zoom = zoomOf(build, weapon);
  const all = [
    ...ownEffectsOf(weapon, zoom.effects, strength),
    ...collect(weapon, exaltedOf(weapon, strength, assumptions), NONE),
    ...moduleEffectsOf(equipped, library).filter((effect) => isKept(effect, assumptions)),
  ];
  const locking = equipped.map(({ module }) => module);
  const free = applyLocks(all, locking);
  const switches = switchesOf(build, free.effects, locking);
  const spawned = collectSpawns(equipped);
  return {
    effects: free.effects,
    spawns: spawned.spawns,
    ...{ ...reloadsOf(equipped), ...collectExplosions(equipped, { build, weapon }) },
    ...{
      ...procsBrought(equipped, weapon, library),
      buffs: buffsOn(equipped, spawned.spawns, weapon),
    },
    converts: [...formConverts(weapon), ...collectConverts(equipped, enemy, library)],
    conditionals: switches.conditionals,
    warnings: [
      ...warnings,
      ...zoom.warnings,
      ...spawned.warnings,
      ...free.warnings,
      ...switches.warnings,
      ...checksOf(build, { weapon, equipped, effects: free.effects }),
    ],
  };
};
