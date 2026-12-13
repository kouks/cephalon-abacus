import { useId, useState } from 'react';

import { must } from '@abacus/data/assert';
import type { HitTrace } from '@abacus/engine';

import { defined } from '@/ui/props';

import { withBuffs } from '../builds';
import { conditionalsOf, type Write } from '../conditionalsTab';
import {
  buffsSummaryOf,
  combatSummaryOf,
  CONDITIONS_TABS,
  type ConditionsTab,
  conditionalsSummaryOf,
} from '../conditionsSummary';
import { warframeSummaryOf } from '../warframe';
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

/** The dialog's tabs' contents, each writing into the build or the scenario. */
const contentsOf = (
  props: ConditionsSectionProps,
  hit: HitTrace | undefined,
  onSetStatuses: () => void,
) => {
  const { library, build: shown, scenario, onChange } = props;
  const { build } = shown;
  const weapon = must(library.weapons.get(build.weaponId), 'The build’s weapon is in the library');
  const write: Write = (next) => {
    onChange({ ...shown, build: { ...build, ...next } });
  };
  return {
    warframe: { library, build: shown, gains: props.gains, onChange },
    combat: {
      scenario,
      weapon,
      stances: [...library.stances.values()],
      onChange: props.onScenarioChange,
    },
    // Where the shots go is the target's, which every build shares, as the combat settings are.
    effort: { scenario, library, onChange: props.onScenarioChange },
    conditionals: conditionalsOf(props, hit, { write, onSetStatuses, weaponName: weapon.name }),
    chips: chipsOf(props),
    picker: pickerOf(props),
  };
};

/** A line for each tab of the fight conditions, which opens the dialog at it. */
export const useConditionsSection = (props: ConditionsSectionProps) => {
  const [tab, setTab] = useState<ConditionsTab>();
  const [isTargetOpen, setTargetOpen] = useState(false);
  const { library, build, scenario, attacks } = props;
  const hit = attacks?.[0]?.shots[0]?.shot.hits[0]?.hit.trace;
  const contents = contentsOf(props, hit, () => {
    setTargetOpen(true);
  });
  const summaries = {
    warframe: warframeSummaryOf(build.warframe ?? {}, library),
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
    // The target, over the dialog, where a status a module counts is set: new each time, as Change target's.
    target: isTargetOpen
      ? { library, scenario, onOpenChange: setTargetOpen, onChange: props.onTargetChange }
      : undefined,
  };
};
