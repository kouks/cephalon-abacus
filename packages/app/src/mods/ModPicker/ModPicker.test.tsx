import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { library, moduleOf, weaponOf } from '@/testing/library';

import { ModPicker } from './ModPicker';

const modules = [...library.modules.values()];

const picker = (kind: 'mod' | 'arcane' = 'mod') => {
  const onPick = vi.fn();
  const onEquip = vi.fn();
  render(
    <ModPicker
      weapon={weaponOf('soma-prime')}
      kind={kind}
      modules={modules}
      equipped={[moduleOf('serration')]}
      onPick={onPick}
      onEquip={onEquip}
    />,
  );
  return Object.assign(onPick, { onEquip });
};

it('finds a mod and picks it at the rank chosen, by keyboard alone', async () => {
  const onPick = picker();
  await userEvent.tab();
  await userEvent.keyboard('heavy caliber');
  await userEvent.tab();
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
  await userEvent.tab();
  expect(document.activeElement?.textContent).toContain('Heavy Caliber');
  await userEvent.keyboard('{Enter}');
  expect(onPick).toHaveBeenCalledWith('heavy-caliber', 7);
});

it('picks a mod at its max where the rank chosen is above it', async () => {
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
  picker('arcane');
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search arcanes' }), 'zzz');
  expect(screen.getAllByText('Nothing fits')).toHaveLength(1);
});

it('puts a right-clicked mod in the first free slot, at the rank chosen', async () => {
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
