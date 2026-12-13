import { useId, useState } from 'react';

import { must } from '@abacus/data/assert';
import type { Conditionals } from '@abacus/data/schema/conditionals';
import type { Scenario } from '@abacus/data/schema/scenario';

import { withBuild } from '@/combat/combat';
import type { Switched } from '@/conditions/conditionals';
import { holsterRowOf } from '@/conditions/holster';
import { killRateOf } from '@/conditions/killRate';
import { defined } from '@/ui/props';

import { withBuffs } from '../builds';
import {
  buffsSummaryOf,
  combatSummaryOf,
  CONDITIONS_TABS,
  type ConditionsTab,
  conditionalsSummaryOf,
} from '../conditionsSummary';
import type { ConditionsSectionProps } from './ConditionsSection';

/** Each buff's chip, writing a new strength or its removal into the build. */
const chipsOf = ({ library, build, onChange }: ConditionsSectionProps) => {
  const buffs = build.buffs ?? [];
  return buffs.map((buff) => ({
    key: buff.moduleId,
    module: must(library.modules.get(buff.moduleId), 'A buff is in the library'),
    ...defined({ abilityStrength: buff.abilityStrength }),
    playerStrength: build.build.abilityStrength ?? 1,
    onStrengthChange: (abilityStrength: number | undefined) => {
      const next = { moduleId: buff.moduleId, ...defined({ abilityStrength }) };
      onChange(
        withBuffs(
          build,
          buffs.map((each) => (each === buff ? next : each)),
        ),
      );
    },
    onRemove: () => {
      onChange(
        withBuffs(
          build,
          buffs.filter((each) => each !== buff),
        ),
      );
    },
  }));
};

type Write = (next: Partial<Scenario['build']>) => void;

/** Every buff to tick, those in the fight ticked: a tick adds one after the others. */
const pickerOf = ({ library, build, onChange }: ConditionsSectionProps) => {
  const buffs = build.buffs ?? [];
  return {
    modules: [...library.modules.values()],
    added: buffs.map(({ moduleId }) => moduleId),
    onChange: (moduleId: string, isAdded: boolean) => {
      const others = buffs.filter((each) => each.moduleId !== moduleId);
      onChange(withBuffs(build, isAdded ? [...others, { moduleId }] : others));
    },
  };
};

/** The row that reloads by holstering, where something reloads the first firing mode so. */
const holsterOf = (
  { scenario, attacks, onScenarioChange }: ConditionsSectionProps,
  name: string,
) => {
  const stats = attacks?.[0]?.stats;
  if (stats === undefined) return undefined;
  return holsterRowOf({
    stats,
    weaponName: name,
    onChange: (isUsed) => {
      onScenarioChange(withBuild(scenario, { holsterReload: isUsed ? true : undefined }));
    },
  });
};

/** The dialog's tabs' contents, each writing into the build or the scenario. */
const contentsOf = (props: ConditionsSectionProps, switches: readonly Switched[]) => {
  const { library, build: shown, scenario, onChange } = props;
  const { build } = shown;
  const weapon = must(library.weapons.get(build.weaponId), 'The build’s weapon is in the library');
  const write: Write = (next) => {
    onChange({ ...shown, build: { ...build, ...next } });
  };
  return {
    combat: {
      scenario,
      weapon,
      stances: [...library.stances.values()],
      onChange: props.onScenarioChange,
    },
    // Where the shots go is the target's, which every build shares, as the combat settings are.
    effort: { scenario, library, onChange: props.onScenarioChange },
    conditionals: {
      switches,
      conditionals: build.conditionals,
      isAiming: build.aiming !== undefined && build.aiming !== false,
      onChange: (conditionals: Conditionals) => {
        write({ conditionals });
      },
      ...killRateOf({ switches, scenario, onChange: props.onScenarioChange }),
      ...defined({ holster: holsterOf(props, weapon.name) }),
    },
    chips: chipsOf(props),
    picker: pickerOf(props),
  };
};

/** A line for each tab of the fight conditions, which opens the dialog at it. */
export const useConditionsSection = (props: ConditionsSectionProps) => {
  const [tab, setTab] = useState<ConditionsTab>();
  const { library, build, scenario, attacks } = props;
  const switches = attacks?.[0]?.shots[0]?.shot.hits[0]?.hit.trace.switches ?? [];
  const contents = contentsOf(props, switches);
  const summaries = {
    combat: combatSummaryOf(scenario, contents.combat.weapon),
    conditionals: conditionalsSummaryOf(contents.conditionals, scenario),
    buffs: buffsSummaryOf(build, library),
  };
  return {
    headingId: useId(),
    tabs: CONDITIONS_TABS.map(({ id, label }) => ({
      id,
      label,
      summary: summaries[id],
      onOpen: () => {
        setTab(id);
      },
    })),
    dialog: { buildName: props.buildName, tab, onTabChange: setTab, ...contents },
  };
};
