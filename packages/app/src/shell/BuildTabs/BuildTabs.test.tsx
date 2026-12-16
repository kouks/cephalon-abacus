import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { library } from '@/testing/library';

import { BuildTabs } from './BuildTabs';

const BUILDS = [
  { id: 'a', name: 'Felarx' },
  { id: 'b', name: 'Laetum', label: 'Heat' },
];

const renderTabs = (builds = BUILDS) => {
  const handlers = {
    onSelect: vi.fn(),
    onAdd: vi.fn(),
    onDuplicate: vi.fn(),
    onChangeWeapon: vi.fn(),
    onRename: vi.fn(),
    onRemove: vi.fn(),
  };
  render(
    <BuildTabs
      builds={builds}
      selected="a"
      compared={2}
      weapons={[...library.weapons.values()]}
      {...handlers}
    />,
  );
  return handlers;
};

it('marks the build on screen, and opens another by keyboard', async () => {
  const { onSelect } = renderTabs();
  expect(screen.getByRole('button', { name: 'A · Felarx' }).getAttribute('aria-current')).toBe(
    'page',
  );
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'B · Laetum · Heat' }));
  await userEvent.keyboard('{Enter}');
  expect(onSelect).toHaveBeenCalledWith('b');
  expect(screen.getByRole('button', { name: 'Compare 2' })).toBeTruthy();
});

it('labels a build from its menu, by keyboard', async () => {
  const { onRename } = renderTabs();
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Actions for A · Felarx' }),
  );
  await userEvent.keyboard('{Enter}');
  await userEvent.keyboard('{Enter}');
  const label = screen.getByRole('textbox', { name: 'Label' });
  expect(label).toHaveProperty('value', '');
  await userEvent.type(label, 'Viral');
  await userEvent.click(screen.getByRole('button', { name: 'Rename' }));
  expect(onRename).toHaveBeenCalledWith('a', 'Viral');
});

it('duplicates a build from its menu', async () => {
  const { onDuplicate } = renderTabs();
  await userEvent.click(screen.getByRole('button', { name: 'Actions for B · Laetum · Heat' }));
  expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
    'Rename',
    'Change weapon',
    'Duplicate',
    'Remove',
  ]);
  await userEvent.click(screen.getByRole('menuitem', { name: 'Duplicate' }));
  expect(onDuplicate).toHaveBeenCalledWith('b');
});

it('asks before removing a build', async () => {
  const { onRemove } = renderTabs();
  await userEvent.click(screen.getByRole('button', { name: 'Actions for B · Laetum · Heat' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Remove' }));
  expect(onRemove).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Remove build' }));
  expect(onRemove).toHaveBeenCalledWith('b');
});

it('keeps the last build, and adds one for the weapon picked, by keyboard', async () => {
  const { onAdd } = renderTabs([{ id: 'a', name: 'Felarx' }]);
  await userEvent.click(screen.getByRole('button', { name: 'Actions for A · Felarx' }));
  expect(screen.queryByRole('menuitem', { name: 'Remove' })).toBeNull();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('button', { name: /Compare/ })).toBeNull();
  screen.getByRole('button', { name: 'Build' }).focus();
  await userEvent.keyboard('{Enter}');
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Weapon' }));
  await userEvent.keyboard('laetum');
  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect(onAdd).toHaveBeenCalledWith('laetum');
  expect(screen.queryByRole('dialog')).toBeNull();
});

it("changes a build's weapon from its menu, by keyboard", async () => {
  const { onChangeWeapon } = renderTabs();
  screen.getByRole('button', { name: 'Actions for B · Laetum · Heat' }).focus();
  await userEvent.keyboard('{Enter}');
  await userEvent.click(screen.getByRole('menuitem', { name: 'Change weapon' }));
  expect(screen.getByRole('dialog', { name: 'Change weapon' })).toBeTruthy();
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.keyboard('braton');
  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect(onChangeWeapon).toHaveBeenCalledWith('b', 'braton');
});

it('opens a build’s menu by a right-click on its tab, as its chevron does (ABA-477)', async () => {
  const { onDuplicate } = renderTabs();
  await userEvent.pointer({
    keys: '[MouseRight]',
    target: screen.getByRole('button', { name: 'B · Laetum · Heat' }),
  });
  // Focus is in the menu, so the keyboard goes on from Shift+F10 or the Menu key.
  expect(screen.getByRole('menu').contains(document.activeElement)).toBe(true);
  await userEvent.click(screen.getByRole('menuitem', { name: 'Duplicate' }));
  expect(onDuplicate).toHaveBeenCalledWith('b');
  expect(screen.queryByRole('menu')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Actions for A · Felarx' }));
  expect(screen.getByRole('menu')).toBeTruthy();
});

it('leaves a right-click on Compare to the browser, as it has no menu', () => {
  renderTabs();
  expect(fireEvent.contextMenu(screen.getByRole('button', { name: 'Compare 2' }))).toBe(true);
  expect(screen.queryByRole('menu')).toBeNull();
  expect(fireEvent.contextMenu(screen.getByRole('button', { name: 'A · Felarx' }))).toBe(false);
});
