import type { Trigger } from '@abacus/data/schema/condition';
import type { Conditionals } from '@abacus/data/schema/conditionals';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { HitTrace } from '@abacus/engine';

import { withBuild } from '@/combat/combat';
import { isSpentIn } from '@/conditions/conditionals';
import { holsterRowOf } from '@/conditions/holster';
import { ratesOf } from '@/conditions/rates';
import { playerReadersOf } from '@/conditions/playerReaders';
import { statusNotesOf } from '@/conditions/statusNotes';
import { defined } from '@/ui/props';

import type { ConditionsSectionProps } from './ConditionsSection/ConditionsSection';

/** Writes settings into the build shown. */
export type Write = (next: Partial<Scenario['build']>) => void;

/** The row that reloads by holstering, where something reloads the first firing mode so. */
const holsterOf = (props: ConditionsSectionProps, weaponName: string) => {
  const stats = props.attacks?.[0]?.stats;
  const onChange = (isUsed: boolean) => {
    props.onScenarioChange(withBuild(props.scenario, { holsterReload: isUsed ? true : undefined }));
  };
  return stats === undefined ? undefined : holsterRowOf({ stats, weaponName, onChange });
};

/**
 * The Conditionals tab's: the switches, the player's stats, the statuses modules read, and reloading
 * by holstering.
 */
export const conditionalsOf = (
  props: ConditionsSectionProps,
  hit: HitTrace | undefined,
  options: {
    readonly write: Write;
    readonly onSetStatuses: () => void;
    readonly weaponName: string;
    readonly kills: readonly Trigger[];
    /** What spends a conditional's stacks: a shot, or a melee weapon's swing. */
    readonly shot: string;
  },
) => {
  const { library, scenario } = props;
  const { build } = props.build;
  const { write, onSetStatuses, weaponName, kills, shot } = options;
  const switches = hit?.switches ?? [];
  return {
    switches,
    conditionals: build.conditionals,
    isAiming: build.aiming !== undefined && build.aiming !== false,
    onChange: (conditionals: Conditionals) => {
      write({ conditionals });
    },
    kills,
    ...ratesOf({ switches, scenario, kills, onChange: props.onScenarioChange }),
    statusNotes: statusNotesOf({ library, scenario, ...defined({ hit }) }),
    onSetStatuses,
    readers: playerReadersOf({
      library,
      scenario,
      onChange: (player) => {
        write({ player });
      },
    }),
    isSpent: isSpentIn(library),
    shot,
    buffIds: (props.build.buffs ?? []).map(({ moduleId }) => moduleId),
    ...defined({ holster: holsterOf(props, weaponName) }),
  };
};
