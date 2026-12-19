import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Result } from '@abacus/engine';

import { holsterRowOf } from '@/conditions/holster';
import type { Build } from '@/shell/builds';
import { buffsSummaryOf, combatSummaryOf, conditionalsSummaryOf } from '@/shell/conditionsSummary';
import { warframeSummaryOf } from '@/shell/warframe';

export type On = { readonly scenario: Scenario; readonly library: Library };

/** Whether it reloads by holstering, which the Conditionals line says where it does. */
const holsterOf = (result: Result | undefined, weaponName: string | undefined) => {
  const stats = result?.byAttack[0]?.stats;
  if (stats === undefined || weaponName === undefined) return {};
  const holster = holsterRowOf({ stats, weaponName, onChange: () => undefined });
  return holster === undefined ? {} : { holster };
};

/** The switches of the first hit, which the Conditionals line counts, as the build screen does. */
const switchesOf = (result: Result | undefined) =>
  result?.byAttack[0]?.shots[0]?.shot.hits[0]?.hit.trace.switches ?? [];

/** Each tab's line, as the build screen's ConditionsSection words it. */
export const conditionsOf = (
  build: Build,
  result: Result | undefined,
  { scenario, library }: On,
) => {
  const weapon = library.weapons.get(scenario.build.weaponId);
  const switches = switchesOf(result);
  return {
    warframe: warframeSummaryOf(build.warframe ?? {}, library, build.pieces),
    combat: weapon === undefined ? '' : combatSummaryOf(scenario, weapon),
    conditionals: conditionalsSummaryOf({ switches, ...holsterOf(result, weapon?.name) }, scenario),
    buffs: buffsSummaryOf(build, library),
  };
};
