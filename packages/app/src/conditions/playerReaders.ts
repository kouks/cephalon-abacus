import type { Library } from '@abacus/data/load/library';
import type { Module } from '@abacus/data/schema/module';
import type { Player } from '@abacus/data/schema/player';
import type { Scenario } from '@abacus/data/schema/scenario';

import { numberOrNone } from '@/combat/combatFields';
import type { NumberFieldProps } from '@/ui/NumberField/NumberField';
import { defined } from '@/ui/props';

import { startingStacks, type Switched } from './conditionals';
import {
  givesWords,
  isStackedReader,
  type PlayerNote,
  playerNoteOf,
  readerOf,
  type Stat,
  STAT_NAMES,
  statsOf,
} from './playerStats';

/** A Warframe's overshields stop at 1,200, or 2,400 with Harrow's passive (wiki, Shield). */
const MOST_OVERSHIELDS = 2400;

const LABELS: Readonly<Record<Stat, string>> = {
  armor: 'Armor',
  shields: 'Shields',
  overshields: 'Overshields',
  energy: 'Energy',
  maxEnergy: 'Max energy',
};

/** A module in the build that reads the player's stats, a field for each (ABA-315). */
export type PlayerReader = {
  readonly moduleId: string;
  readonly name: string;
  /** "reads your armor": its row's words, where it has no switch. */
  readonly reads: string;
  readonly fields: readonly (NumberFieldProps & { readonly key: Stat })[];
  /** Under its name: Primary Overcharge's "100 of 150 energy set: under 90%". */
  readonly note?: PlayerNote;
};

type ReadersOptions = {
  readonly library: Library;
  readonly scenario: Scenario;
  readonly switches: readonly Switched[];
  readonly onChange: (player: Player) => void;
};

type FieldContext = Omit<ReadersOptions, 'library' | 'switches'> & {
  readonly module: Module;
  readonly player: Player;
  /** Max energy is a field too, so energy stops at it. */
  readonly readsMax: boolean;
  /** The energy is the mean that its casts leave: T-118's each cast at what it leaves. */
  readonly isMean: boolean;
};

/** The player with a stat set; a max energy under the energy set takes the energy down with it. */
const withStat = (player: Player, stat: Stat, value: number): Player => {
  const next = { ...player, [stat]: value };
  const isUnder = stat === 'maxEnergy' && value > 0 && (player.energy ?? 0) > value;
  return isUnder ? { ...next, energy: value } : next;
};

const mostOf = (stat: Stat, { player, readsMax }: FieldContext) => {
  if (stat === 'overshields') return MOST_OVERSHIELDS;
  return stat === 'energy' && readsMax && (player.maxEnergy ?? 0) > 0
    ? player.maxEnergy
    : undefined;
};

const fieldOf = (stat: Stat, context: FieldContext) => {
  const { module, player, isMean, onChange } = context;
  const reader = readerOf(module, stat);
  const amount = player[stat] ?? 0;
  return {
    key: stat,
    label: stat === 'energy' && isMean ? 'Mean energy left' : LABELS[stat],
    value: amount,
    minValue: 0,
    ...defined({
      maxValue: mostOf(stat, context),
      description: reader === undefined ? undefined : givesWords(reader, amount),
    }),
    onChange: numberOrNone((value) => {
      onChange(withStat(player, stat, value ?? 0));
    }),
  };
};

/** The stacks its switch starts the fight with: the casts, for Secondary Surge. */
const stacksOf = (module: Module, { scenario: { build }, switches }: ReadersOptions) => {
  const switched = switches.find(({ source }) => source.id === module.id);
  const isAiming = build.aiming !== undefined && build.aiming !== false;
  return switched === undefined ? 0 : startingStacks(switched, build.conditionals, isAiming);
};

/** Each module in the build that reads the player's armor, shields or energy, with its fields. */
export const playerReadersOf = (options: ReadersOptions): readonly PlayerReader[] => {
  const { library, scenario } = options;
  const player = scenario.build.player ?? {};
  const modules = scenario.build.modules.flatMap(({ moduleId }) => {
    const module = library.modules.get(moduleId);
    return module !== undefined && statsOf(module).length > 0 ? [module] : [];
  });
  const readsMax = modules.some((module) => statsOf(module).includes('maxEnergy'));
  return modules.map((module) => {
    const stats = statsOf(module);
    const isMean = isStackedReader(module) && stacksOf(module, options) > 1;
    const context = { ...options, module, player, readsMax, isMean };
    return {
      moduleId: module.id,
      name: module.name,
      reads: `reads your ${STAT_NAMES[stats[0] ?? 'armor']}`,
      fields: stats.map((stat) => fieldOf(stat, context)),
      ...defined({ note: playerNoteOf(module, player) }),
    };
  });
};
