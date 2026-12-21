import type { Library } from '@abacus/data/load/library';
import type { Module } from '@abacus/data/schema/module';
import type { Player } from '@abacus/data/schema/player';
import type { Scenario } from '@abacus/data/schema/scenario';

import { numberOrNone } from '@/combat/combatFields';
import type { NumberFieldProps } from '@/ui/NumberField/NumberField';
import { defined } from '@/ui/props';

import { type Stat, statsOf } from './playerStats';

/** A Warframe's overshields stop at 1,200, or 2,400 with Harrow's passive (wiki, Shield). */
const MOST_OVERSHIELDS = 2400;

type Build = Scenario['build'];

type StatsOptions = {
  readonly library: Library;
  readonly build: Build;
  readonly onChange: (build: Build) => void;
};

export type StatField = NumberFieldProps & { readonly key: string };

/**
 * The player with a max energy set. A fight has the Warframe always at its max, so the energy
 * follows it; Secondary Surge's mean energy left, where set apart, stays, at most the max (Pavel,
 * 13 Dec 2026).
 */
export const withMaxEnergy = (player: Player, maxEnergy: number | undefined): Player => {
  const { energy, maxEnergy: was, ...rest } = player;
  const follows = energy === undefined || energy === was || maxEnergy === undefined;
  const left = follows ? maxEnergy : Math.min(energy, maxEnergy);
  return { ...rest, ...defined({ energy: left, maxEnergy }) };
};

/** A stat the build may not have set: none shows an empty field (NaN), and an emptied one none. */
const statField = (key: string, value: number | undefined, write: (value?: number) => void) => ({
  key,
  value: value ?? Number.NaN,
  minValue: 0,
  onChange: numberOrNone(write),
});

const LABELS: Readonly<Record<Exclude<Stat, 'energy' | 'maxEnergy'>, string>> = {
  health: 'Health',
  armor: 'Armor',
  shields: 'Shields',
  overshields: 'Overshields',
};

/**
 * The Warframe's stats, as plain fields (ABA-356): health, armor, energy, which is the max, and
 * ability strength; shields and overshields, and ability range and duration, where a module in the
 * build reads them.
 */
export const warframeStatsOf = ({
  library,
  build,
  onChange,
}: StatsOptions): readonly StatField[] => {
  const player = build.player ?? {};
  const read = new Set(
    build.modules.flatMap(({ moduleId }) => {
      const module = library.modules.get(moduleId);
      return module === undefined ? [] : statsOf(module);
    }),
  );
  const write = (next: Player) => {
    onChange({ ...build, player: next });
  };
  const of = (stat: keyof typeof LABELS) => ({
    ...statField(stat, player[stat], (value) => {
      write(defined({ ...player, [stat]: value }));
    }),
    label: LABELS[stat],
  });
  const shields = (['shields', 'overshields'] as const).filter((stat) => read.has(stat));
  return [
    of('health'),
    of('armor'),
    {
      ...statField('energy', player.maxEnergy, (value) => {
        write(withMaxEnergy(player, value));
      }),
      label: 'Energy',
    },
    abilityField(build, onChange, STRENGTH),
    ...spanFields({ library, build, onChange }),
    ...shields.map((stat) => ({
      ...of(stat),
      ...(stat === 'overshields' && { maxValue: MOST_OVERSHIELDS }),
    })),
  ];
};

type Ability = readonly ['abilityStrength' | 'abilityRange' | 'abilityDuration', string];

/** The Warframe's ability strength, which its own buffs scale with (BIBLE §13). */
const STRENGTH: Ability = ['abilityStrength', 'Ability strength'];

const RANGE: Ability = ['abilityRange', 'Ability range'];
const DURATION: Ability = ['abilityDuration', 'Ability duration'];

/**
 * Contagion Cloud takes range and duration (ABA-642), Seek's punch through range (ABA-606) and
 * Redline duration (T-121).
 */
const readsOf = (module: Module): readonly Ability[] => {
  if (module.deathExplosion?.byAbility === true) return [RANGE, DURATION];
  return [RANGE, DURATION].filter(([name]) =>
    module.effects.some(({ value }) => typeof value !== 'number' && value.times.includes(name)),
  );
};

/** The range and duration a module in the build scales with, in that order. */
const spanOf = ({ modules }: Library, build: Build) => {
  const read = new Set(
    build.modules.flatMap(({ moduleId }) => {
      const module = modules.get(moduleId);
      return module === undefined ? [] : readsOf(module);
    }),
  );
  return [RANGE, DURATION].filter((each) => read.has(each));
};

const abilityField = (
  build: Build,
  onChange: StatsOptions['onChange'],
  [key, label]: Ability,
): StatField => ({
  key,
  label,
  unit: 'percent',
  value: build[key] ?? 1,
  minValue: 0.01,
  step: 0.01,
  // Emptied, it is the 100% a build without one has.
  onChange: numberOrNone((value = 1) => {
    onChange({ ...build, [key]: value });
  }),
});

/** Range and duration, where a module in the build scales with them. */
const spanFields = ({ library, build, onChange }: StatsOptions): readonly StatField[] =>
  spanOf(library, build).map((each) => abilityField(build, onChange, each));
