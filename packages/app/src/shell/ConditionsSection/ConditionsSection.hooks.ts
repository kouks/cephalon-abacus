import { useId, useState } from 'react';

import { must } from '@abacus/data/assert';
import type { Conditionals } from '@abacus/data/schema/conditionals';
import type { Scenario } from '@abacus/data/schema/scenario';

import { withBuild } from '@/combat/combat';
import { holsterRowOf } from '@/conditions/holster';
import { killRateOf } from '@/conditions/killRate';
import { defined } from '@/ui/props';

import { withBuffs } from '../builds';
import { conditionsSummaryOf } from '../conditionsSummary';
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

/** The buffs in the fight, and the picker that adds the rest. */
const buffsOf = (props: ConditionsSectionProps) => {
  const { library, build, onChange } = props;
  const buffs = build.buffs ?? [];
  return {
    chips: chipsOf(props),
    picker: {
      modules: [...library.modules.values()],
      added: buffs.map(({ moduleId }) => moduleId),
      onPick: (moduleId: string) => {
        onChange(withBuffs(build, [...buffs, { moduleId }]));
      },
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

/** Whether it is open, kept as the section's, and the line that sums it up while it isn't. */
const useFolding = () => {
  const [isOpen, setOpen] = useState(true);
  return {
    isOpen,
    headingId: useId(),
    toggleLabel: isOpen ? 'Hide conditions' : 'Show conditions',
    handleToggle: () => setOpen(!isOpen),
  };
};

/** The fight's settings, conditionals, buffs and effort, each writing into the build or scenario. */
export const useConditionsSection = (props: ConditionsSectionProps) => {
  const { library, build: shown, scenario, attacks, onChange } = props;
  const { build } = shown;
  const switches = attacks?.[0]?.shots[0]?.shot.hits[0]?.hit.trace.switches ?? [];
  const weapon = must(library.weapons.get(build.weaponId), 'The build’s weapon is in the library');
  const holster = holsterOf(props, weapon.name);
  const write: Write = (next) => {
    onChange({ ...shown, build: { ...build, ...next } });
  };
  return {
    ...useFolding(),
    summary: conditionsSummaryOf({ build: shown, scenario, library, switches, holster }),
    combat: {
      scenario,
      weapon,
      stances: [...library.stances.values()],
      onChange: props.onScenarioChange,
    },
    conditionals: {
      switches,
      conditionals: build.conditionals,
      isAiming: build.aiming !== undefined && build.aiming !== false,
      onChange: (conditionals: Conditionals) => {
        write({ conditionals });
      },
      ...killRateOf({ switches, scenario, onChange: props.onScenarioChange }),
      ...defined({ holster }),
    },
    ...buffsOf(props),
    // Where the shots go is the target's, which every build shares, as the combat settings are.
    effort: { scenario, library, onChange: props.onScenarioChange },
  };
};
