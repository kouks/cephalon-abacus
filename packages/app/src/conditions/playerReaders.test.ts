import { describe, expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';
import type { Player } from '@abacus/data/schema/player';
import type { Scenario } from '@abacus/data/schema/scenario';

import { DEFAULT_BUILDS } from '@/shell/builds';
import { library } from '@/testing/library';
import { switchesOf } from '@/testing/switches';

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
  const switches = switchesOf({ weaponId: build.weaponId, moduleIds: [moduleId] });
  return { readers: playerReadersOf({ library, scenario, switches, onChange }), onChange };
};

const onlyOf = (moduleId: string, player?: Player, settings?: Partial<Scenario['build']>) =>
  must(readersOf(moduleId, player, settings).readers[0], `${moduleId} reads a stat`);

const gives = (moduleId: string, player: Player) =>
  onlyOf(moduleId, player).fields.map(({ label, description }) => [label, description]);

describe('playerReadersOf', () => {
  it('gives Primary Bulwark +1% damage an armor past 1,000, up to +500%', () => {
    expect(onlyOf('primary-bulwark').reads).toBe('reads your armor');
    expect(gives('primary-bulwark', { armor: 1400 })).toEqual([['Armor', '+400% damage']]);
    expect(gives('primary-bulwark', { armor: 2000 })).toEqual([['Armor', '+500% damage']]);
    expect(gives('primary-bulwark', {})).toEqual([['Armor', '+0% damage']]);
  });

  it('gives Melee Retaliation 30% a whole 200 shields, half as much for overshields', () => {
    expect(gives('melee-retaliation', { shields: 1300, overshields: 600 })).toEqual([
      ['Shields', '+180% damage'],
      ['Overshields', '+45% damage'],
    ]);
    const overshields = onlyOf('melee-retaliation').fields[1];
    expect(overshields?.maxValue).toBe(2400);
  });

  it('gives Primary Overcharge 35% of max energy as multishot, and says if the energy meets 90%', () => {
    expect(gives('primary-overcharge', { energy: 150, maxEnergy: 150 })).toEqual([
      ['Energy', undefined],
      ['Max energy', '+52.5% multishot'],
    ]);
    expect(onlyOf('primary-overcharge', { energy: 150, maxEnergy: 150 }).note).toEqual({
      text: '150 of 150 energy set: meets 90%',
      isWarning: false,
    });
    expect(onlyOf('primary-overcharge', { energy: 100, maxEnergy: 150 }).note).toEqual({
      text: '100 of 150 energy set: under 90%',
      isWarning: true,
    });
    expect(onlyOf('primary-overcharge').note).toBeUndefined();
  });

  it('keeps the energy at most the max energy, and takes it down with a lower max', () => {
    const { readers, onChange } = readersOf('primary-overcharge', { energy: 150, maxEnergy: 150 });
    const [energy, max] = must(readers[0], 'Overcharge reads energy').fields;
    expect(energy?.maxValue).toBe(150);
    max?.onChange?.(100);
    expect(onChange).toHaveBeenLastCalledWith({ energy: 100, maxEnergy: 100 });
    energy?.onChange?.(Number.NaN);
    expect(onChange).toHaveBeenLastCalledWith({ energy: 0, maxEnergy: 150 });
  });

  it('says what a Secondary Surge cast adds, and that the energy is the mean of several', () => {
    const surge = (stacks: number) =>
      onlyOf(
        'secondary-surge',
        { energy: 150 },
        {
          weaponId: 'lex-prime',
          conditionals: {
            all: 'off',
            overrides: [
              { sourceId: 'secondary-surge', trigger: 'onAbilityCast', state: { stacks } },
            ],
          },
        },
      );
    expect(surge(1).fields.map(({ label, description }) => [label, description])).toEqual([
      ['Energy', '+75% a cast'],
    ]);
    expect(surge(1).note?.text).toBe('A cast adds 0.5% of your energy: 1.75x at 150');
    expect(surge(2).fields[0]?.label).toBe('Mean energy left');
  });

  it('lists no module that reads none', () => {
    expect(readersOf('galvanized-savvy').readers).toEqual([]);
  });
});
