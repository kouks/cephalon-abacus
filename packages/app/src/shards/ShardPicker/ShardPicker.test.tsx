import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { library } from '@/testing/library';

import { type Shard, shardsOf, type Strength } from '../shardOptions';
import { ShardPicker } from './ShardPicker';

const SHARDS = shardsOf(library);

const TOPAZ = SHARDS.find(({ id }) => id === 'tauforged-topaz-shard-heat-kill-critical-chance');

const renderPicker = (value: Shard | undefined, strength: Strength = 'tauforged') => {
  const onChange = vi.fn<(id: string) => void>();
  render(
    <ShardPicker
      label="Shard 1"
      shards={SHARDS}
      value={value}
      strength={strength}
      onChange={onChange}
    />,
  );
  return onChange;
};

const rows = () => screen.getAllByRole('option').map((option) => option.textContent);

it("shows the slot's shard by its colour, and its whole name to screen readers", () => {
  renderPicker(TOPAZ);
  const field = screen.getByRole('button', { name: /Shard 1/ });
  expect(field.textContent).toContain('Topaz');
  expect(screen.getByRole('button', { name: /^Tauforged Topaz: Secondary/ })).toBe(field);
});

it('opens on its strength, the search focused, None first, each row its bonus and value', async () => {
  renderPicker(TOPAZ);
  await userEvent.click(screen.getByRole('button', { name: /Shard 1/ }));
  expect(document.activeElement).toBe(screen.getByRole('searchbox', { name: 'Find a shard' }));
  expect(rows()[0]).toBe('None');
  expect(rows()).toHaveLength(1 + 14);
  const topaz = screen.getByRole('option', {
    name: 'Tauforged Topaz: Secondary Critical Chance on Heat Kills, +75%',
  });
  expect(topaz.getAttribute('aria-selected')).toBe('true');
  expect(topaz.textContent).toBe('Secondary Critical Chance on Heat Kills+75%');
  expect(screen.getByRole('group', { name: 'Topaz' })).toBeTruthy();
});

it("switches strength in the list alone, leaving the slot's shard until one is picked", async () => {
  const onChange = renderPicker(TOPAZ);
  await userEvent.click(screen.getByRole('button', { name: /Shard 1/ }));
  await userEvent.click(screen.getByRole('radio', { name: 'Normal' }));
  expect(screen.getByRole('option', { name: /^Topaz: Secondary/ })).toBeTruthy();
  expect(screen.queryByRole('option', { name: /^Tauforged/ })).toBeNull();
  await userEvent.keyboard('{Escape}');
  expect(onChange).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: /^Tauforged Topaz/ })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: /Shard 1/ }));
  await userEvent.click(screen.getByRole('radio', { name: 'Normal' }));
  await userEvent.click(screen.getByRole('option', { name: /^Crimson: Melee/ }));
  expect(onChange).toHaveBeenLastCalledWith('crimson-shard-melee-critical-damage');
});

it('picks a shard by keyboard alone: a search, then Down and Enter', async () => {
  const onChange = renderPicker(undefined);
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  await userEvent.keyboard('crimson melee');
  expect(rows()).toEqual(['Melee Critical Damage+37.5%']);
  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect(onChange).toHaveBeenLastCalledWith('tauforged-crimson-shard-melee-critical-damage');
  expect(screen.queryByRole('listbox')).toBeNull();
});

it('empties the slot by None', async () => {
  const onChange = renderPicker(TOPAZ);
  await userEvent.click(screen.getByRole('button', { name: /Shard 1/ }));
  await userEvent.click(screen.getByRole('option', { name: 'None' }));
  expect(onChange).toHaveBeenLastCalledWith('none');
});

it('hides None and the colours with nothing found while searching, and says when none is', async () => {
  renderPicker(undefined, 'normal');
  await userEvent.click(screen.getByRole('button', { name: /Shard 1/ }));
  await userEvent.keyboard('violet');
  const listbox = screen.getByRole('listbox');
  expect(
    within(listbox)
      .getAllByRole('group')
      .map((group) => group.textContent),
  ).toHaveLength(1);
  expect(rows()).toHaveLength(3);
  await userEvent.keyboard('zz');
  expect(screen.getByText('Nothing found')).toBeTruthy();
  expect(screen.getByText('No shard’s colour or bonus has "violetzz".')).toBeTruthy();
});

it('opens again on its strength, the search cleared', async () => {
  renderPicker(TOPAZ);
  await userEvent.click(screen.getByRole('button', { name: /Shard 1/ }));
  await userEvent.click(screen.getByRole('radio', { name: 'Normal' }));
  await userEvent.keyboard('violet{Escape}{Escape}');
  expect(screen.queryByRole('listbox')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: /Shard 1/ }));
  expect(screen.getByRole('searchbox')).toHaveProperty('value', '');
  expect(screen.getByRole('radio', { name: 'Tauforged' }).getAttribute('aria-checked')).toBe(
    'true',
  );
});
