import type { AttackMetrics } from '@abacus/engine';

import { formatSeconds } from '@/format/numbers';

type Stats = AttackMetrics['stats'];

/** Whether the attack reloads by holstering: its reload's totals name the holster (BIBLE §9). */
export const isHolstered = ({ reloadTime }: Stats) =>
  reloadTime?.totals.some(({ bucket }) => bucket === 'holsterReload') ?? false;

/** What reloads the weapon while holstered: the modules that add to it, else the weapon itself. */
const sourcesOf = ({ holsterReload }: Stats, weaponName: string) => {
  const names = holsterReload.totals.flatMap(({ contributions }) =>
    contributions.map(({ source }) => source.name),
  );
  return names.length === 0 ? weaponName : [...new Set(names)].join(', ');
};

type HolsterRowOptions = {
  readonly stats: Stats;
  readonly weaponName: string;
  readonly onChange: (isUsed: boolean) => void;
};

/**
 * The conditional row that reloads by holstering in place of the reload, where something reloads
 * the weapon while holstered: absent where nothing does.
 */
export const holsterRowOf = ({ stats, weaponName, onChange }: HolsterRowOptions) => {
  const { holsterReload, reloadTime } = stats;
  if (holsterReload.value <= 0 || reloadTime === undefined) return undefined;
  const isUsed = isHolstered(stats);
  const reload = isUsed ? reloadTime.base : reloadTime.value;
  return {
    name: sourcesOf(stats, weaponName),
    trigger: 'use holster to reload',
    stacks: isUsed ? 1 : 0,
    maxStacks: 1,
    note: `Holstered ${formatSeconds(1 / holsterReload.value)} to fill the magazine, in place of the ${formatSeconds(reload)} reload`,
    onChange: (stacks: number) => {
      onChange(stacks > 0);
    },
  };
};
