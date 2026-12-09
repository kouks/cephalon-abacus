import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { BuildTabs } from './BuildTabs';

const BUILDS = [
  { id: 'a', name: 'Felarx' },
  { id: 'b', name: 'Laetum' },
];

const renderTabs = (builds = BUILDS) => {
  const handlers = {
    onSelect: vi.fn(),
    onAdd: vi.fn(),
    onCopy: vi.fn(),
    onRename: vi.fn(),
    onRemove: vi.fn(),
  };
  render(<BuildTabs builds={builds} selected="a" {...handlers} />);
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
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'B · Laetum' }));
  await userEvent.keyboard('{Enter}');
  expect(onSelect).toHaveBeenCalledWith('b');
  expect(screen.getByRole('button', { name: 'Compare 2' })).toBeTruthy();
});

it('renames a build from its menu, by keyboard', async () => {
  const { onRename } = renderTabs();
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Actions for A · Felarx' }),
  );
  await userEvent.keyboard('{Enter}');
  await userEvent.keyboard('{Enter}');
  const name = screen.getByRole('textbox', { name: 'Name' });
  await userEvent.clear(name);
  await userEvent.type(name, 'Felarx, Heat');
  await userEvent.click(screen.getByRole('button', { name: 'Rename' }));
  expect(onRename).toHaveBeenCalledWith('a', 'Felarx, Heat');
});

it('asks before removing a build', async () => {
  const { onRemove } = renderTabs();
  await userEvent.click(screen.getByRole('button', { name: 'Actions for B · Laetum' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Remove' }));
  expect(onRemove).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Remove build' }));
  expect(onRemove).toHaveBeenCalledWith('b');
});

it('keeps the last build, and adds one', async () => {
  const { onAdd } = renderTabs([{ id: 'a', name: 'Felarx' }]);
  await userEvent.click(screen.getByRole('button', { name: 'Actions for A · Felarx' }));
  expect(screen.queryByRole('menuitem', { name: 'Remove' })).toBeNull();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('button', { name: /Compare/ })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Build' }));
  expect(onAdd).toHaveBeenCalledOnce();
});
