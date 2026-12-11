import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { library, moduleOf, weaponOf } from '@/testing/library';

import { elementPartsOf, type ModFilter } from '../pickable';
import { ModPicker, type ModPickerProps } from './ModPicker';

const modules = [...library.modules.values()];

type Kept = 'isOpen' | 'onOpenChange' | 'filter' | 'onFilterChange';

/** Open until its button folds it, its filter cleared to start, as its section keeps them. */
const Folding = (props: Omit<ModPickerProps, Kept> & { readonly filter?: ModFilter }) => {
  const [isOpen, setOpen] = useState(true);
  const [filter, setFilter] = useState(props.filter);
  return (
    <ModPicker
      {...props}
      isOpen={isOpen}
      onOpenChange={setOpen}
      filter={filter}
      onFilterChange={setFilter}
    />
  );
};

const picker = (filter?: ModFilter) => {
  const onPick = vi.fn();
  const onEquip = vi.fn();
  render(
    <Folding
      {...(filter && { filter })}
      weapon={weaponOf('soma-prime')}
      modules={modules}
      parts={elementPartsOf(library.damageTypes)}
      equipped={[moduleOf('serration')]}
      onPick={onPick}
      onEquip={onEquip}
    />,
  );
  return Object.assign(onPick, { onEquip });
};

it('finds a mod and picks it at its max rank, by keyboard alone', async () => {
  const onPick = picker();
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.keyboard('heavy caliber');
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement?.textContent).toContain('Heavy Caliber');
  await userEvent.keyboard('{Enter}');
  expect(onPick).toHaveBeenCalledWith('heavy-caliber', 10);
});

it('picks a mod at its max rank by a click', async () => {
  const onPick = picker();
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search mods' }), 'split chamber');
  await userEvent.click(screen.getByRole('row', { name: /^Split Chamber/ }));
  expect(onPick).toHaveBeenCalledWith('split-chamber', 5);
});

it('leaves out what the build has on, and says what that excludes', async () => {
  picker();
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search mods' }), 'serration');
  const rows = screen.getAllByRole('row').map((row) => row.textContent);
  expect(rows).toHaveLength(2);
  expect(rows.every((row) => row.includes("Can't go with Serration"))).toBe(true);
});

it('says so when nothing matches', async () => {
  picker();
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search mods' }), 'zzz');
  expect(screen.getAllByText('Nothing fits')).toHaveLength(1);
  // The search shows what was typed; the message doesn't quote it.
  expect(screen.getByText(/^No mods for [\w ]+ match\.$/)).toBeTruthy();
});

it('lists exilus mods with the rest, and no arcanes, which have a dialog of their own', async () => {
  picker();
  const search = screen.getByRole('searchbox', { name: 'Search mods' });
  await userEvent.type(search, 'ammo drum');
  expect(screen.getByRole('row', { name: /^Ammo Drum/ })).toBeTruthy();
  await userEvent.clear(search);
  await userEvent.type(search, 'merciless');
  expect(screen.queryByRole('row', { name: /Merciless/ })).toBeNull();
  expect(screen.getByText('Nothing fits')).toBeTruthy();
});

it('shows damage or exilus mods alone, and both once the chosen one is pressed again, by keyboard', async () => {
  picker('damage');
  const damage = screen.getByRole('radio', { name: 'Damage' });
  expect(damage.getAttribute('aria-checked')).toBe('true');
  expect(names().some((name) => name.includes('Heavy Caliber'))).toBe(true);
  expect(names().some((name) => name.includes('Ammo Drum'))).toBe(false);
  damage.focus();
  await userEvent.keyboard('{ArrowRight}{Enter}');
  expect(names().some((name) => name.includes('Ammo Drum'))).toBe(true);
  expect(names().some((name) => name.includes('Heavy Caliber'))).toBe(false);
  await userEvent.keyboard('{Enter}');
  expect(screen.getByRole('radio', { name: 'Exilus' }).getAttribute('aria-checked')).toBe('false');
  expect(names().some((name) => name.includes('Ammo Drum'))).toBe(true);
  expect(names().some((name) => name.includes('Heavy Caliber'))).toBe(true);
});

it('puts a right-clicked mod in the first free slot, at its max rank', async () => {
  const { onEquip } = picker();
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search mods' }), 'split chamber');
  await userEvent.pointer({
    keys: '[MouseRight]',
    target: screen.getByRole('row', { name: /^Split Chamber/ }),
  });
  expect(onEquip).toHaveBeenCalledWith('split-chamber', 5);
});

it('gives every mod a drag handle, so the keyboard and screen readers can drag it too', () => {
  const warn = vi.spyOn(console, 'warn');
  picker();
  const rows = screen.getAllByRole('row');
  const handles = rows.filter((row) => within(row).queryByRole('button', { name: /drag/i }));
  expect(handles).toHaveLength(rows.length);
  expect(warn.mock.calls.flat().join('\n')).not.toContain('slot="drag"');
  warn.mockRestore();
});

const names = () => screen.getAllByRole('row').map((row) => row.textContent);

it('finds a combined element by its parts', async () => {
  picker();
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search mods' }), 'toxin');
  expect(names().some((name) => name.includes('Malignant Force'))).toBe(true);
});

it('marks each polarity in its filter, and names it in words', async () => {
  picker();
  await userEvent.click(screen.getByRole('button', { name: /Any polarity/ }));
  const madurai = screen.getByRole('option', { name: 'Madurai' });
  expect(madurai.querySelector('svg')).not.toBeNull();
  await userEvent.click(madurai);
  const shown = screen.getByRole('button', { name: /^Madurai/ });
  expect(shown.querySelector('svg[aria-label="Madurai polarity"]')).not.toBeNull();
});

it('opens sorted by drain, and keeps one polarity and sorts by name, by keyboard alone', async () => {
  picker();
  const drains = names().map((name) => Number(/Drain (\d+)/.exec(name)?.[1]));
  expect(drains).toEqual([...drains].sort((a, b) => b - a));
  expect(drains[0]).toBeGreaterThan(drains.at(-1) ?? 0);
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.keyboard('{Enter}{ArrowDown}{Enter}');
  expect(names().some((name) => name.includes('Heavy Caliber'))).toBe(true);
  expect(names().some((name) => name.includes('Critical Delay'))).toBe(false);
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.keyboard('{ArrowLeft}{Enter}');
  const shown = names();
  expect(shown).toEqual([...shown].sort((a, b) => a.localeCompare(b)));
});

it('folds away by its button, and opens again, by keyboard', async () => {
  picker();
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Hide mods' }));
  expect(document.activeElement?.getAttribute('aria-expanded')).toBe('true');
  await userEvent.keyboard('{Enter}');
  expect(screen.queryByRole('grid')).toBeNull();
  const show = screen.getByRole('button', { name: 'Show mods' });
  expect(show.getAttribute('aria-expanded')).toBe('false');
  show.focus();
  await userEvent.keyboard('{Enter}');
  expect(screen.getByRole('grid', { name: 'Mods for Soma Prime' })).toBeTruthy();
});

it('folds the card dragged, until the drag ends', () => {
  picker();
  const row = screen.getByRole('row', { name: /^Split Chamber/ });
  const dataTransfer = {
    items: { add: () => undefined },
    dropEffect: 'copy',
    effectAllowed: 'all',
  };
  fireEvent.dragStart(row, { dataTransfer });
  expect(row.querySelector('[data-dragged]')).not.toBeNull();
  expect(
    screen.getByRole('row', { name: /^Heavy Caliber/ }).querySelector('[data-dragged]'),
  ).toBeNull();
  fireEvent.dragEnd(row, { dataTransfer });
  expect(row.querySelector('[data-dragged]')).toBeNull();
});
