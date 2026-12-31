import { useId, useState } from 'react';

import { must } from '@abacus/data/assert';
import { killTriggersOf } from '@abacus/data/schema/neverMet';
import type { HitTrace } from '@abacus/engine';

import { attackWordsOf } from '@/format/attackWords';

import { chipsOf, pickerOf } from '../buffsTab';
import { conditionalsOf, type Write } from '../conditionalsTab';
import { buffsRowsOf, conditionalsRowsOf, type TipRow, warframeRowsOf } from '../conditionsRows';
import {
  buffsSummaryOf,
  combatPartsOf,
  type ConditionsTab,
  conditionalsSummaryOf,
  tabsFor,
} from '../conditionsSummary';
import { warframeSummaryOf } from '../warframe';
import type { ConditionsSectionProps } from './ConditionsSection';

/** The dialog's tabs' contents, each writing into the build or the scenario. */
const contentsOf = (
  props: ConditionsSectionProps,
  hit: HitTrace | undefined,
  onSetStatuses: () => void,
) => {
  const { library, build: shown, scenario, onChange } = props;
  const { build } = shown;
  const weapon = must(library.weapons.get(build.weaponId), 'The build’s weapon is in the library');
  const attack = weapon.attacks.find(({ id }) => id === build.attackId) ?? weapon.attacks[0];
  const write: Write = (next) => {
    onChange({ ...shown, build: { ...build, ...next } });
  };
  return {
    warframe: { library, build: shown, gains: props.gains, onChange },
    combat: { scenario, weapon, onChange: props.onScenarioChange },
    // Where the shots go is the target's, which every build shares, as the combat settings are.
    effort: { scenario, library, onChange: props.onScenarioChange },
    conditionals: conditionalsOf(props, hit, {
      write,
      onSetStatuses,
      weaponName: weapon.name,
      kills: killTriggersOf(weapon, attack?.flags),
      shot: attackWordsOf(weapon).shot,
    }),
    chips: chipsOf(props, hit),
    picker: pickerOf(props),
  };
};

type Contents = ReturnType<typeof contentsOf>;

/** Each tab's line, and its tooltip's rows: every item in full, or the line where it has none. */
const linesOf = ({ library, build, scenario }: ConditionsSectionProps, contents: Contents) => {
  const combat = combatPartsOf(scenario, contents.combat.weapon);
  const lines: Record<ConditionsTab, { summary: string; rows: readonly TipRow[] }> = {
    warframe: {
      summary: warframeSummaryOf(build.warframe ?? {}, library, build.pieces),
      rows: warframeRowsOf(build.warframe ?? {}, library),
    },
    combat: { summary: combat.join(' · '), rows: combat.map((name) => ({ name })) },
    conditionals: {
      summary: conditionalsSummaryOf(contents.conditionals, scenario),
      rows: conditionalsRowsOf(contents.conditionals, scenario),
    },
    buffs: { summary: buffsSummaryOf(build, library), rows: buffsRowsOf(build, library) },
  };
  return (tab: ConditionsTab) => {
    const { summary, rows } = lines[tab];
    return { summary, rows: rows.length > 0 ? rows : [{ name: summary }] };
  };
};

/** A line for each tab of the fight conditions, which opens the dialog at it. */
export const useConditionsSection = (props: ConditionsSectionProps) => {
  const [tab, setTab] = useState<ConditionsTab>();
  const [isTargetOpen, setTargetOpen] = useState(false);
  const { library, scenario, attacks } = props;
  const hit = attacks?.[0]?.shots[0]?.shot.hits[0]?.hit.trace;
  const contents = contentsOf(props, hit, () => {
    setTargetOpen(true);
  });
  const lineOf = linesOf(props, contents);
  const tabs = tabsFor(contents.combat.weapon);
  return {
    headingId: useId(),
    isMelee: contents.combat.weapon.melee !== undefined,
    tabs: tabs.map(({ id, label }) => ({
      id,
      label,
      ...lineOf(id),
      onOpen: () => {
        setTab(id);
      },
    })),
    dialog: { buildName: props.buildName, tabs, tab, onTabChange: setTab, ...contents },
    // The target, over the dialog, where a status a module counts is set: new each time, as Change target's.
    target: isTargetOpen
      ? { library, scenario, onOpenChange: setTargetOpen, onChange: props.onTargetChange }
      : undefined,
  };
};
