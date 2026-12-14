import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import type { Slot } from '@abacus/data/schema/weaponClass';

import { library } from '@/testing/library';

import { BuffPicker } from './BuffPicker';

const renderPicker = (added: readonly string[] = [], slot: Slot = 'primary') => {
  const handleChange = vi.fn();
  render(
    <BuffPicker
      modules={[...library.modules.values()]}
      slot={slot}
      added={added}
      onChange={handleChange}
    />,
  );
  return handleChange;
};

const box = (name: string) =>
  screen.getByRole<HTMLInputElement>('checkbox', { name: new RegExp(`^${name}`) });

const group = (name: string) => screen.getByRole('radio', { name: new RegExp(`^${name}`) });

it('lists every buff that reaches the weapon by group, each saying what it gives', () => {
  renderPicker(['roar']);
  const vulnerable = screen.getByRole('group', { name: 'Vulnerability' });
  expect(
    within(vulnerable).getByRole('checkbox', { name: 'Hakchum (in its storm) 2.5x Cold taken' }),
  ).toBeTruthy();
  expect(box('Roar').checked).toBe(true);
  expect(box('Damage Blessing').checked).toBe(false);
  expect(screen.queryByRole('checkbox', { name: /^Warcry/ })).toBeNull();
});

it('shows the group picked, with how many of each are in the fight', async () => {
  renderPicker(['roar', 'vicious-bond', 'hakchum']);
  expect(group('All').textContent).toBe('All 3');
  expect(group('Companion').textContent).toBe('Companion 1');
  expect(group('Armor strips').textContent).toBe('Armor strips');
  await userEvent.click(group('Companion'));
  expect(box('Vicious Bond')).toBeTruthy();
  expect(screen.queryByRole('checkbox', { name: /^Roar/ })).toBeNull();
});

it('finds a buff by name in every group, and ticks it by keyboard', async () => {
  const handleChange = renderPicker();
  await userEvent.click(group('Companion'));
  await userEvent.type(screen.getByRole('searchbox'), 'sonar');
  await userEvent.tab();
  await userEvent.keyboard(' ');
  expect(handleChange).toHaveBeenCalledWith('sonar', true);
});

it('puts a choice of one together, the second after "or"', () => {
  renderPicker(['deaths-harvest']);
  const choice = screen.getByRole('group', { name: "One of Death's Harvest and Reap" });
  const names = within(choice)
    .getAllByRole('checkbox')
    .map((each) => each.closest('label')?.textContent);
  expect(names).toEqual(["Death's Harvest 1.5x damage taken", 'or Reap 1.5x damage taken']);
});

it('unticks one in the fight, to take it out', async () => {
  const handleChange = renderPicker(['roar']);
  await userEvent.click(box('Roar'));
  expect(handleChange).toHaveBeenCalledWith('roar', false);
});

it('says when nothing is found', async () => {
  renderPicker();
  await userEvent.type(screen.getByRole('searchbox'), 'serration');
  expect(screen.getByText('None is called "serration".')).toBeTruthy();
});
