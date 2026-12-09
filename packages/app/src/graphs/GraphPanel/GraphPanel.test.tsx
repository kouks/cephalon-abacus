import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { GraphPanel, type GraphPanelProps } from './GraphPanel';

const renderPanel = (props: Partial<GraphPanelProps> = {}) => {
  const handlers = {
    onRename: vi.fn(),
    onAddSeries: vi.fn(),
    onRemoveSeries: vi.fn(),
    onMoveUp: vi.fn(),
    onRemove: vi.fn(),
  };
  render(
    <GraphPanel
      title="Damage"
      series={[
        { id: 'damage', label: 'Damage' },
        { id: 'health', label: 'Health' },
      ]}
      addable={[{ id: 'armor', label: 'Armor' }]}
      {...handlers}
      {...props}
    >
      <span>Graph</span>
    </GraphPanel>,
  );
  return handlers;
};

it('renames the graph from its menu, by keyboard', async () => {
  const { onRename } = renderPanel();
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Actions for Damage' }));
  await userEvent.keyboard('{Enter}{Enter}');
  const title = screen.getByRole('textbox', { name: 'Title' });
  await userEvent.clear(title);
  await userEvent.type(title, 'Burst');
  await userEvent.click(screen.getByRole('button', { name: 'Rename' }));
  expect(onRename).toHaveBeenCalledWith('Burst');
});

it('adds a series, removes one, and moves the graph up', async () => {
  const { onAddSeries, onRemoveSeries, onMoveUp } = renderPanel();
  await userEvent.click(screen.getByRole('button', { name: 'Series' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Armor' }));
  expect(onAddSeries).toHaveBeenCalledWith('armor');
  await userEvent.click(screen.getByRole('button', { name: /Remove.*Health/ }));
  expect(onRemoveSeries).toHaveBeenCalledWith('health');
  await userEvent.click(screen.getByRole('button', { name: 'Actions for Damage' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Move graph up' }));
  expect(onMoveUp).toHaveBeenCalled();
});

it('offers no move up for the top graph', async () => {
  renderPanel({ isFirst: true });
  await userEvent.click(screen.getByRole('button', { name: 'Actions for Damage' }));
  expect(screen.queryByRole('menuitem', { name: 'Move graph up' })).toBeNull();
});
