import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import { scalesWithStrength } from '@/buffs/buffs';
import { startingStacks, triggerWords } from '@/conditions/conditionals';
import { formatShare, formatStat } from '@/format/numbers';
import { defined } from '@/ui/props';

import type { Build } from './builds';
import { type ConditionalsTab, countedOf, killRateIn } from './conditionsSummary';
import { isShardSlot, WARFRAME_SLOTS, type WarframeLayout, type WarframeSlot } from './warframe';

/** A line of a band cell's tooltip: what it is, what sets it off, and what it is at. */
export type TipRow = { readonly name: string; readonly detail?: string; readonly state?: string };

const nameOf = (library: Library, moduleId: string) =>
  library.modules.get(moduleId)?.name ?? moduleId;

const detailOf = (slot: WarframeSlot) => {
  if (isShardSlot(slot)) return 'shard';
  return slot === 'aura' ? 'aura' : 'arcane';
};

/** The aura, the arcanes and the shards, in slot order. */
export const warframeRowsOf = (warframe: WarframeLayout, library: Library): readonly TipRow[] =>
  WARFRAME_SLOTS.flatMap((slot) => {
    const moduleId = warframe[slot]?.moduleId;
    if (moduleId === undefined) return [];
    return [{ name: nameOf(library, moduleId), detail: detailOf(slot) }];
  });

/** "On" or "Off" for a switch, "2 of 4" for one with stacks. */
const stateOf = (stacks: number, most: number) => {
  if (most > 1) return `${String(stacks)} of ${String(most)}`;
  return stacks > 0 ? 'On' : 'Off';
};

/** Each conditional the line counts, reloading by holstering, the kills elsewhere and the casts. */
export const conditionalsRowsOf = (
  { switches, holster }: ConditionalsTab,
  scenario: Scenario,
): readonly TipRow[] => {
  const { build, castRate } = scenario;
  const killRate = killRateIn(scenario);
  return [
    ...countedOf(switches).map((each) => ({
      name: each.source.name,
      detail: triggerWords(each.trigger),
      state: stateOf(startingStacks(each, build.conditionals, false), each.maxStacks),
    })),
    ...(holster === undefined
      ? []
      : [{ name: holster.name, detail: holster.trigger, state: stateOf(holster.stacks ?? 0, 1) }]),
    ...(killRate === undefined
      ? []
      : [{ name: 'Kills elsewhere', state: `${formatStat(killRate)} /s` }]),
    ...(castRate === undefined ? [] : [{ name: 'Casts', state: `${formatStat(castRate)} /s` }]),
  ];
};

/** Each buff, and the strength it is cast at where it scales with one. */
export const buffsRowsOf = ({ buffs = [], build }: Build, library: Library): readonly TipRow[] =>
  buffs.map(({ moduleId, abilityStrength }) => {
    const module = library.modules.get(moduleId);
    const strength = abilityStrength ?? build.abilityStrength ?? 1;
    const scales = module !== undefined && scalesWithStrength(module);
    return {
      name: nameOf(library, moduleId),
      ...defined({ state: scales ? `${formatShare(strength)} strength` : undefined }),
    };
  });
