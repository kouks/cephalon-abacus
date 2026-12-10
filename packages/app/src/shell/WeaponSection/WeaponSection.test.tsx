import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';

import { library } from '@/testing/library';

import { type Build, DEFAULT_BUILDS, withSlots } from '../builds';
import { WeaponSection } from './WeaponSection';

const BARE = must(DEFAULT_BUILDS.builds[0], 'A default build');

const section = (build = BARE) => {
  const onChange = vi.fn<(build: Build) => void>();
  render(<WeaponSection library={library} build={build} gains={new Map()} onChange={onChange} />);
  return onChange;
};

const lastSlots = (onChange: ReturnType<typeof section>) => onChange.mock.lastCall?.[0].slots;

it('opens the folded picker when a slot is pressed, the exilus too, and lists mods', async () => {
  section();
  await userEvent.click(screen.getByRole('button', { name: 'Hide mods' }));
  expect(screen.queryByRole('searchbox')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Add mod, Slot 2, empty' }));
  expect(screen.getByRole('searchbox', { name: 'Search mods' })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Hide mods' }));
  await userEvent.click(screen.getByRole('button', { name: 'Add exilus mod, Exilus, empty' }));
  expect(screen.getByRole('searchbox', { name: 'Search mods' })).toBeTruthy();
});

it('puts a mod picked with the exilus pressed in the exilus, or else in the first free slot', async () => {
  const onChange = section();
  await userEvent.click(screen.getByRole('button', { name: 'Add exilus mod, Exilus, empty' }));
  const search = screen.getByRole('searchbox', { name: 'Search mods' });
  await userEvent.type(search, 'point blank');
  await userEvent.click(screen.getByRole('row', { name: /^Point Blank/ }));
  expect(lastSlots(onChange)).toEqual({ '0': { moduleId: 'point-blank', rank: 5 } });
  await userEvent.clear(search);
  await userEvent.type(search, 'shell compression');
  await userEvent.click(screen.getByRole('row', { name: /^Shell Compression/ }));
  expect(lastSlots(onChange)).toEqual({ exilus: { moduleId: 'shell-compression', rank: 5 } });
});

it('opens a dialog of arcanes from the arcane slot, and closes it on the one picked', async () => {
  const onChange = section();
  await userEvent.click(screen.getByRole('button', { name: 'Add arcane, Arcane, empty' }));
  const dialog = screen.getByRole('dialog', { name: 'Arcanes for Felarx' });
  await userEvent.click(within(dialog).getByRole('row', { name: /^Primary Merciless/ }));
  expect(lastSlots(onChange)).toEqual({ arcane: { moduleId: 'primary-merciless', rank: 5 } });
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('empties the arcane slot on a right-click, without opening the dialog', async () => {
  const onChange = section(withSlots(BARE, { arcane: { moduleId: 'primary-merciless', rank: 5 } }));
  await userEvent.pointer({
    keys: '[MouseRight]',
    target: screen.getByRole('button', { name: 'Arcane: Primary Merciless, rank 5' }),
  });
  expect(lastSlots(onChange)).toEqual({});
  expect(screen.queryByRole('dialog')).toBeNull();
});
