import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import type { Module } from '@abacus/data/schema/module';

import { library, weaponOf } from '@/testing/library';
import { felarxRiven } from '@/testing/userRiven';

import { RivenManager, type RivenManagerProps } from './RivenManager';

const toridRiven = { ...felarxRiven, id: 'user:torid-visi-ata', name: 'Torid Visi-ata' };
const arcaRiven = { ...felarxRiven, id: 'user:arca-plasmor-hexatis', name: 'Arca Plasmor Hexatis' };

const propsOf = (props: Partial<RivenManagerProps> = {}): RivenManagerProps => ({
  rivens: [toridRiven, felarxRiven, arcaRiven],
  buildsWith: vi.fn(() => []),
  onDelete: vi.fn(() => Promise.resolve([])),
  onImport: vi.fn(() => Promise.resolve([])),
  exported: vi.fn(() => '{}'),
  traits: library.rivens,
  readText: vi.fn(() => Promise.resolve('')),
  weaponOf: vi.fn(() => weaponOf('felarx')),
  onEdit: vi.fn(() => Promise.resolve([])),
  isOpen: true,
  onOpenChange: vi.fn(),
  ...props,
});

const manager = (props: Partial<RivenManagerProps> = {}) => {
  const all = propsOf(props);
  render(<RivenManager {...all} />);
  return all;
};

/** Presses a riven's action on its corner menu. */
const act = async (name: string, action: 'Edit' | 'Delete') => {
  await userEvent.click(screen.getByRole('button', { name: `Actions for ${name}` }));
  await userEvent.click(screen.getByRole('menuitem', { name: action }));
};

const deleteFrom = (name: string) => act(name, 'Delete');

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
  await deleteFrom('Felarx Critatis');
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
  await deleteFrom('Torid Visi-ata');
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

it('has Edit, then Delete in the danger tone, on each riven’s corner, with no rule (ABA-510)', async () => {
  manager();
  await userEvent.click(screen.getByRole('button', { name: 'Actions for Felarx Critatis' }));
  const menu = screen.getByRole('menu');
  const items = within(menu).getAllByRole('menuitem');
  expect(items.map((item) => item.textContent)).toEqual(['Edit', 'Delete']);
  expect(within(menu).queryByRole('separator')).toBeNull();
});

it('edits a riven in its place, and goes back to it on Cancel, focus on its actions', async () => {
  const buildsWith = vi.fn(() => ['A · Felarx', 'C · Felarx crit']);
  const { onEdit, onOpenChange } = manager({ buildsWith });
  await act('Felarx Critatis', 'Edit');
  expect(screen.queryByRole('dialog', { name: 'Rivens' })).toBeNull();
  const edit = screen.getByRole('dialog', { name: 'Edit riven' });
  expect(within(edit).getByText('On A · Felarx and C · Felarx crit')).toBeTruthy();
  expect(within(edit).queryByRole('button', { name: 'All rivens' })).toBeNull();
  expect(screen.getByRole('textbox', { name: 'Critical Chance' })).toHaveProperty(
    'value',
    '136.7%',
  );
  await userEvent.click(within(edit).getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog', { name: 'Edit riven' })).toBeNull();
  expect(screen.getByRole('dialog', { name: 'Rivens' })).toBeTruthy();
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Actions for Felarx Critatis' }),
  );
  expect(onEdit).not.toHaveBeenCalled();
  expect(onOpenChange).not.toHaveBeenCalled();
});

/** The manager with its rivens kept as a screen keeps them: an edit takes the old one's place. */
const Kept = (props: RivenManagerProps) => {
  const [rivens, setRivens] = useState(props.rivens);
  const onEdit = async (old: Module, riven: Module) => {
    const errors = await props.onEdit(old, riven);
    if (errors.length === 0)
      setRivens((all) => all.map((each) => (each.id === old.id ? riven : each)));
    return errors;
  };
  return <RivenManager {...props} rivens={rivens} onEdit={onEdit} />;
};

it('saves an edit in the old one’s place, and goes back to it, focus on its actions', async () => {
  const onEdit = vi.fn<RivenManagerProps['onEdit']>(() => Promise.resolve([]));
  render(<Kept {...propsOf({ onEdit, rivens: [felarxRiven, toridRiven] })} />);
  await act('Felarx Critatis', 'Edit');
  const value = screen.getByRole('textbox', { name: 'Critical Chance' });
  await userEvent.clear(value);
  await userEvent.type(value, '150');
  await userEvent.tab();
  await userEvent.click(screen.getByRole('button', { name: 'Save riven' }));
  const [old, saved] = onEdit.mock.lastCall ?? [];
  expect(old).toBe(felarxRiven);
  expect(saved?.description).toEqual(['+150% Critical Chance', '+64% Multishot']);
  expect(screen.queryByRole('dialog', { name: 'Edit riven' })).toBeNull();
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: `Actions for ${saved?.name ?? ''}` }),
  );
});

it('stays open and says at its foot why a save fails', async () => {
  manager({ onEdit: () => Promise.resolve(['Bad riven']) });
  await act('Felarx Critatis', 'Edit');
  await userEvent.click(screen.getByRole('button', { name: 'Save riven' }));
  expect(await within(screen.getByRole('alert')).findByText('Bad riven')).toBeTruthy();
  expect(screen.getByRole('dialog', { name: 'Edit riven' })).toBeTruthy();
});

it('says at its foot where a riven’s weapon is not in the library, and opens no form', async () => {
  manager({ weaponOf: () => undefined });
  await act('Felarx Critatis', 'Edit');
  expect(screen.queryByRole('dialog', { name: 'Edit riven' })).toBeNull();
  const alert = screen.getByRole('alert');
  expect(within(alert).getByText('Felarx Critatis: its weapon isn’t in the library')).toBeTruthy();
});
