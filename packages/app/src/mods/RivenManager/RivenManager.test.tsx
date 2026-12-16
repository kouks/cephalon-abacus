import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { felarxRiven } from '@/testing/userRiven';

import { RivenManager, type RivenManagerProps } from './RivenManager';

const toridRiven = { ...felarxRiven, id: 'user:torid-visi-ata', name: 'Torid Visi-ata' };
const arcaRiven = { ...felarxRiven, id: 'user:arca-plasmor-hexatis', name: 'Arca Plasmor Hexatis' };

const manager = (props: Partial<RivenManagerProps> = {}) => {
  const all: RivenManagerProps = {
    rivens: [toridRiven, felarxRiven, arcaRiven],
    buildsWith: vi.fn(() => []),
    onDelete: vi.fn(() => Promise.resolve([])),
    onImport: vi.fn(() => Promise.resolve([])),
    exported: vi.fn(() => '{}'),
    isOpen: true,
    onOpenChange: vi.fn(),
    ...props,
  };
  render(<RivenManager {...all} />);
  return all;
};

it('lists every riven kept, by name, whatever its weapon, under how to add one', () => {
  manager();
  const dialog = screen.getByRole('dialog', { name: 'Rivens' });
  expect(within(dialog).getByText(/^To add a riven, open a build of its weapon/)).toBeTruthy();
  const rows = within(screen.getByRole('grid', { name: 'Rivens' })).getAllByRole('row');
  expect(rows.map((row) => row.getAttribute('data-key'))).toEqual([
    'user:arca-plasmor-hexatis',
    'user:felarx-critatis',
    'user:torid-visi-ata',
  ]);
});

it('asks before deleting, naming the builds it comes off, and deletes once confirmed', async () => {
  const buildsWith = vi.fn(() => ['A · Felarx', 'C · Felarx crit']);
  const { onDelete } = manager({ buildsWith });
  await userEvent.click(screen.getByRole('button', { name: 'Delete Felarx Critatis' }));
  const question = screen.getByRole('alertdialog', { name: 'Delete Felarx Critatis?' });
  expect(buildsWith).toHaveBeenCalledWith('user:felarx-critatis');
  expect(
    within(question).getByText(
      "It comes off 2 builds: A · Felarx and C · Felarx crit. This can't be undone.",
    ),
  ).toBeTruthy();
  expect(onDelete).not.toHaveBeenCalled();
  await userEvent.click(within(question).getByRole('button', { name: 'Delete riven' }));
  expect(onDelete).toHaveBeenCalledExactlyOnceWith('user:felarx-critatis');
  expect(screen.queryByRole('alertdialog')).toBeNull();
});

it('keeps a riven no build uses where the question is cancelled', async () => {
  const { onDelete } = manager();
  await userEvent.click(screen.getByRole('button', { name: 'Delete Torid Visi-ata' }));
  const question = screen.getByRole('alertdialog', { name: 'Delete Torid Visi-ata?' });
  expect(within(question).getByText("This can't be undone.")).toBeTruthy();
  await userEvent.click(within(question).getByRole('button', { name: 'Cancel' }));
  expect(onDelete).not.toHaveBeenCalled();
});

it('imports a file of items, and says at its foot why it can’t', async () => {
  const onImport = vi.fn(() => Promise.resolve(['Not JSON: Unexpected token']));
  manager({ onImport });
  expect(screen.queryByRole('alert')).toBeNull();
  const input = document.querySelector<HTMLInputElement>('input[accept="application/json"]');
  if (input === null) throw new Error('No file input');
  await userEvent.upload(input, new File(['not json'], 'items.json', { type: 'application/json' }));
  expect(onImport).toHaveBeenCalledWith('not json');
  const alert = await screen.findByRole('alert');
  expect(within(alert).getByText('Not JSON: Unexpected token')).toBeTruthy();
});

it('says how to keep a riven where none is, once, and has nothing to export', () => {
  manager({ rivens: [] });
  expect(screen.getByRole('heading', { name: 'No rivens yet' })).toBeTruthy();
  expect(screen.getAllByText(/^To add a riven/)).toHaveLength(1);
  expect(screen.queryByRole('grid')).toBeNull();
  const exporting = screen.getByRole('button', { name: 'Export' });
  expect(exporting.getAttribute('aria-disabled')).toBe('true');
});
