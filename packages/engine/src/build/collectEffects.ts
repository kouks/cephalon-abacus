import type { Library } from '@abacus/data/load/library';
import type { Effect } from '@abacus/data/schema/effect';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { collect, NONE, shardsIn } from './collect';
import { checkElements } from './composition/checkElements';
import { findWeapon, withEvolutions } from './incarnon';
import { collectInflicts } from './inflicts';
import { findConditionals } from './conditionals';
import type { Equipped } from './equip';
import { equip } from './equip';
import { applyLocks } from './locks';
import { boostOf, setsWorn } from './sets';
import { collectSpawns } from './spawns';
import type { Collected, CollectedEffect, Warning } from './types';
import type { Assumptions } from '@/assumptions';
import { unknownHooks } from '@/hooks/patchAttack';
import { procHooksOf } from '@/hooks/procHooks';
import { DEFAULT_ASSUMPTIONS } from '@/assumptions';

type Exalting = Pick<Assumptions, 'exaltedScalesWithStrength'>;
type Assumed = Exalting & Pick<Assumptions, 'outsideFieldTriples'>;

/** An exalted weapon deals × its warframe's ability strength, if `exaltedScalesWithStrength` (T-82). */
const exaltedOf = (
  { scalesWithAbilityStrength }: Weapon,
  strength: number,
  { exaltedScalesWithStrength }: Exalting,
): readonly Effect[] =>
  scalesWithAbilityStrength === true && exaltedScalesWithStrength
    ? [{ bucket: 'damage.base', op: 'MULTIPLY', value: strength - 1 }]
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

/**
 * The modules' effects, with their sets' boosts and the shards they count, then the sets' bonuses ×
 * the pieces that count (BIBLE §13).
 */
const moduleEffectsOf = (equipped: readonly Equipped[], { sets }: Library) => {
  const worn = setsWorn(equipped, sets);
  const shards = shardsIn(equipped.map(({ module }) => module));
  return [
    ...equipped.flatMap((each) =>
      collect(
        each.module,
        each.module.effects.filter(({ fromRank = 0 }) => each.rank >= fromRank),
        { ...each, boost: boostOf(each.module, worn), shards },
      ),
    ),
    ...worn.flatMap(({ set, count }) => collect(set, set.effects, { share: count, strength: 1 })),
  ];
};

/** Status stacks modules inflict, and the hooks that add procs, theirs or the weapon's (BIBLE §14). */
const procsBrought = (equipped: readonly Equipped[], weapon: Weapon, library: Library) => ({
  inflicts: collectInflicts(equipped),
  ...procHooksOf(
    new Map([
      ...(weapon.perkHooks ?? []).map((id) => [id, 1] as const),
      ...equipped.flatMap(({ module, share }) =>
        (module.hooks ?? []).map((id) => [id, share] as const),
      ),
    ]),
    library,
  ),
});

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

/**
 * The effects of everything in the scenario: the weapon's passives and zoom level, the build's
 * modules and the mission's modifiers, in that order, then the bonuses of the sets they are pieces
 * of (BIBLE §5, §13), and the extra hits and status stacks the modules give. It scales them by rank,
 * and by ability strength where they say so, the weapon's own too (the Regulators', ABA-435), leaves
 * out modules that exclude each other and effects on locked buckets, and lists the build's
 * conditionals.
 */
export const collectEffects = (
  { build, enemy }: Scenario,
  library: Library,
  assumptions: Assumed = DEFAULT_ASSUMPTIONS,
): Collected => {
  const weapon = findWeapon(library, build.weaponId);
  const strength = build.abilityStrength ?? 1;
  const { modules, instances } = withEvolutions(build, weapon, library);
  const { equipped, warnings } = equip([...instances, ...enemy.modifiers], { modules, strength });
  const zoom = zoomOf(build, weapon);
  const all = [
    ...collect(weapon, [...(weapon.innatePassives ?? []), ...zoom.effects], { share: 1, strength }),
    ...collect(weapon, exaltedOf(weapon, strength, assumptions), NONE),
    ...moduleEffectsOf(equipped, library).filter((effect) => isKept(effect, assumptions)),
  ];
  const free = applyLocks(
    all,
    equipped.map(({ module }) => module),
  );
  const switches = findConditionals(
    free.effects,
    build.conditionals,
    (build.aiming ?? false) !== false,
  );
  const spawned = collectSpawns(equipped);
  return {
    effects: free.effects,
    spawns: spawned.spawns,
    ...procsBrought(equipped, weapon, library),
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
