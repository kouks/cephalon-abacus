import { describe, expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';
import type { Player } from '@abacus/data/schema/player';
import type { Scenario } from '@abacus/data/schema/scenario';

import { DEFAULT_BUILDS } from '@/shell/builds';
import { library } from '@/testing/library';

import { playerReadersOf } from './playerReaders';

const felarx = must(DEFAULT_BUILDS.builds[0], 'A default build');

const readersOf = (
  moduleId: string,
  player: Player = {},
  settings: Partial<Scenario['build']> = {},
) => {
  const onChange = vi.fn<(player: Player) => void>();
  const build = { ...felarx.build, modules: [{ moduleId }], player, ...settings };
  const scenario = { ...DEFAULT_BUILDS.shared, build };
  return { readers: playerReadersOf({ library, scenario, onChange }), onChange };
};

const onlyOf = (moduleId: string, player?: Player, settings?: Partial<Scenario['build']>) =>
  must(readersOf(moduleId, player, settings).readers[0], `${moduleId} reads a stat`);

describe('playerReadersOf', () => {
  it('has Secondary Surge’s mean energy left, the max until set apart, and what a cast adds', () => {
    const surge = onlyOf(
      'secondary-surge',
      { energy: 150, maxEnergy: 300 },
      { weaponId: 'lex-prime' },
    );
    expect(
      surge.fields.map(({ label, description, maxValue }) => [label, description, maxValue]),
    ).toEqual([['Mean energy left', '+75% a cast', 300]]);
    expect(surge.note).toBe('A cast adds 0.5% of your energy: 1.75x at 150');
    expect(onlyOf('secondary-surge', { maxEnergy: 300 }).fields[0]?.value).toBe(300);
  });

  it('writes the energy left, and the max again where the field is emptied', () => {
    const { readers, onChange } = readersOf('secondary-surge', { energy: 150, maxEnergy: 300 });
    const field = must(readers[0], 'Surge reads energy').fields[0];
    field?.onChange?.(200);
    expect(onChange).toHaveBeenLastCalledWith({ energy: 200, maxEnergy: 300 });
    field?.onChange?.(Number.NaN);
    expect(onChange).toHaveBeenLastCalledWith({ energy: 300, maxEnergy: 300 });
  });

  it('lists none of the modules whose stats are the Warframe tab’s alone', () => {
    for (const moduleId of [
      'primary-bulwark',
      'melee-retaliation',
      'primary-overcharge',
      'galvanized-savvy',
    ])
      expect(readersOf(moduleId).readers).toEqual([]);
  });
});
