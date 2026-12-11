import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Menu } from './Menu';

const ITEMS = [
  { id: 'damage', label: 'Damage over time', section: 'Graph' },
  { id: 'health', label: 'Enemy health', section: 'Graph' },
  { id: 'buffs', label: 'Buff uptime', section: 'Track' },
];

it('opens from its button, moves with the arrow keys, and acts on Enter', async () => {
  const handleAction = vi.fn();
  render(
    <Menu
      trigger={{ children: 'Add a graph', icon: 'plus' }}
      items={ITEMS}
      onAction={handleAction}
    />,
  );
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  expect(screen.getByRole('menu')).toBeDefined();
  expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Damage over time' }));
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
  expect(handleAction).toHaveBeenCalledWith('buffs');
  expect(screen.queryByRole('menu')).toBeNull();
  await waitFor(() => {
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Add a graph' }));
  });
});

it('closes on Escape without acting', async () => {
  const handleAction = vi.fn();
  render(<Menu trigger={{ children: 'Add a graph' }} items={ITEMS} onAction={handleAction} />);
  await userEvent.tab();
  await userEvent.keyboard('{ArrowDown}');
  expect(screen.getByRole('menu')).toBeDefined();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('menu')).toBeNull();
  expect(handleAction).not.toHaveBeenCalled();
});

it('opens a submenu by the right arrow, and acts on its item', async () => {
  const handleAction = vi.fn();
  render(
    <Menu
      trigger={{ children: 'Actions' }}
      items={[
        { id: 'rename', label: 'Rename' },
        { id: 'series', label: 'Series', items: [{ id: 'health', label: 'Health' }] },
      ]}
      onAction={handleAction}
    />,
  );
  await userEvent.tab();
  await userEvent.keyboard('{Enter}{ArrowDown}{ArrowRight}');
  await waitFor(() => {
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Health' }));
  });
  await userEvent.keyboard('{Enter}');
  expect(handleAction).toHaveBeenCalledWith('health');
});

it('keeps a menu of settings open as they are toggled, each ticked while on', async () => {
  const handleAction = vi.fn();
  render(
    <Menu
      trigger={{ children: 'Events shown' }}
      items={[
        { id: 'reload', label: 'Reloads', isChecked: true },
        { id: 'death', label: 'Death', isChecked: false },
      ]}
      onAction={handleAction}
    />,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Events shown' }));
  expect(screen.getByRole('menuitemcheckbox', { name: 'Reloads', checked: true })).toBeTruthy();
  await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Death', checked: false }));
  await userEvent.keyboard('{ArrowUp}{Enter}');
  expect(handleAction.mock.calls).toEqual([['death'], ['reload']]);
  expect(screen.getByRole('menu')).toBeTruthy();
});

it('keeps the menu open as a submenu’s settings are toggled', async () => {
  const handleAction = vi.fn();
  render(
    <Menu
      trigger={{ children: 'Actions' }}
      items={[
        { id: 'rename', label: 'Rename' },
        {
          id: 'series',
          label: 'Series',
          items: [
            { id: 'health', label: 'Health', isChecked: true },
            { id: 'armor', label: 'Armor', isChecked: false },
          ],
        },
      ]}
      onAction={handleAction}
    />,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
  expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeTruthy();
  await userEvent.click(screen.getByRole('menuitem', { name: 'Series' }));
  await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'Health' }));
  await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Armor' }));
  expect(handleAction.mock.calls).toEqual([['health'], ['armor']]);
  expect(screen.getAllByRole('menu')).toHaveLength(2);
});
