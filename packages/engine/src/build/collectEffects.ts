import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';
import type { Effect } from '@abacus/data/schema/effect';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { checkElements } from './composition/checkElements';
import { findConditionals } from './conditionals';
import { equip } from './equip';
import { applyLocks } from './locks';
import { collectSpawns } from './spawns';
import type { Collected, CollectedEffect, Source } from './types';

const collect = ({ id, name }: Source, effects: readonly Effect[], share: number) =>
  effects.map(({ value, ...effect }): CollectedEffect => {
    const isScaled = typeof value === 'object';
    return {
      ...effect,
      source: { id, name },
      value: (isScaled ? value.value : value) * share,
      times: isScaled ? value.times : [],
    };
  });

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
 * The effects of everything in the scenario: the weapon's passives and zoom level, the build's
 * modules and the mission's modifiers, in that order (BIBLE §5, §13), and the extra hits the modules give. It scales
 * them by rank, leaves out modules that exclude each other and effects on locked buckets, and lists
 * the build's conditionals.
 */
export const collectEffects = ({ build, enemy }: Scenario, library: Library): Collected => {
  const weapon = must(library.weapons.get(build.weaponId), `No weapon "${build.weaponId}"`);
  const { equipped, warnings } = equip([...build.modules, ...enemy.modifiers], library.modules);
  const zoom = zoomOf(build, weapon);

  const all = [
    ...collect(weapon, weapon.innatePassives ?? [], 1),
    ...collect(weapon, zoom.effects, 1),
    ...equipped.flatMap(({ module, share }) => collect(module, module.effects, share)),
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
    conditionals: switches.conditionals,
    warnings: [
      ...warnings,
      ...zoom.warnings,
      ...spawned.warnings,
      ...free.warnings,
      ...switches.warnings,
      ...checkElements(build, weapon, free.effects),
    ],
  };
};
