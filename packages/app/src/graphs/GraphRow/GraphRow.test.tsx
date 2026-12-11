import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { GraphRow, type GraphRowProps } from './GraphRow';

const renderRow = (props: Partial<GraphRowProps> = {}) => {
  const handlers = {
    onRename: vi.fn(),
    onToggleSeries: vi.fn(),
    onMoveUp: vi.fn(),
    onMoveDown: vi.fn(),
    onRemove: vi.fn(),
  };
  render(
    <GraphRow
      title="Damage"
      legend={[
        { id: 'tier-0', label: 'White', value: '34,440', color: 'white', kind: 'bar' },
        { id: 'health', label: 'Health', value: '2.7B', color: 'red', kind: 'line' },
      ]}
      scale={['4K', '2K', '0']}
      side={['2.7B', '1.4B', '0']}
      series={[
        { id: 'crits', label: 'Direct by crit tier', isShown: true },
        { id: 'armor', label: 'Armor', isShown: false },
      ]}
      end={20}
      {...handlers}
      {...props}
    >
      <span>Graph</span>
    </GraphRow>,
  );
  return handlers;
};

it('names what it shows in the window, with each value', () => {
  renderRow();
  const items = screen.getAllByRole('listitem').map(({ textContent }) => textContent);
  expect(items).toEqual(['White34,440', 'Health2.7B']);
});

it('renames the graph from its menu, by keyboard', async () => {
  const { onRename } = renderRow();
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Actions for Damage' }));
  await userEvent.keyboard('{Enter}{Enter}');
  const title = screen.getByRole('textbox', { name: 'Title' });
  await userEvent.clear(title);
  await userEvent.type(title, 'Burst');
  await userEvent.click(screen.getByRole('button', { name: 'Rename' }));
  expect(onRename).toHaveBeenCalledWith('Burst');
});

it('shows a series from its submenu, and moves the graph', async () => {
  const { onToggleSeries, onMoveUp, onMoveDown } = renderRow();
  await userEvent.click(screen.getByRole('button', { name: 'Actions for Damage' }));
  await userEvent.click(screen.getByRole('menuitem', { name: /^Series/ }));
  await userEvent.click(
    await screen.findByRole('menuitemcheckbox', { name: 'Armor', checked: false }),
  );
  expect(onToggleSeries).toHaveBeenCalledWith('armor');
  await userEvent.keyboard('{Escape}{Escape}');
  await userEvent.click(screen.getByRole('button', { name: 'Actions for Damage' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Move up' }));
  await userEvent.click(screen.getByRole('button', { name: 'Actions for Damage' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Move down' }));
  expect(onMoveUp).toHaveBeenCalled();
  expect(onMoveDown).toHaveBeenCalled();
});

it('offers no move up for the top graph, and no move down for the bottom one', async () => {
  renderRow({ isFirst: true, isLast: true });
  await userEvent.click(screen.getByRole('button', { name: 'Actions for Damage' }));
  expect(screen.queryByRole('menuitem', { name: 'Move up' })).toBeNull();
  expect(screen.queryByRole('menuitem', { name: 'Move down' })).toBeNull();
});
