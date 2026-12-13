import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { library, weaponOf } from '@/testing/library';
import { felarxRiven } from '@/testing/userRiven';

import { RivenDialog, type RivenDialogProps } from './RivenDialog';

const dialog = (props: Partial<RivenDialogProps> = {}) => {
  const all: RivenDialogProps = {
    weapon: weaponOf('felarx'),
    traits: library.rivens,
    rivens: [felarxRiven],
    isOpen: true,
    onOpenChange: vi.fn(),
    onSave: vi.fn(() => Promise.resolve([])),
    onEquip: vi.fn(() => []),
    onDelete: vi.fn(() => Promise.resolve([])),
    onImport: vi.fn(() => Promise.resolve([])),
    exported: vi.fn(() => '{}'),
    readText: vi.fn(() => Promise.resolve('')),
    ...props,
  };
  render(<RivenDialog {...all} />);
  return all;
};

const typeRiven = async () => {
  for (const [place, name, value] of [
    ['Positive 1', 'Critical Chance', '110'],
    ['Positive 2', 'Multishot', '150'],
  ] as const) {
    await userEvent.click(screen.getByRole('button', { name: new RegExp(place) }));
    await userEvent.click(screen.getByRole('option', { name }));
    await userEvent.type(screen.getByRole('textbox', { name }), value);
    await userEvent.tab();
  }
};

it('saves and equips a riven typed in, then closes', async () => {
  const { onSave, onOpenChange } = dialog();
  await typeRiven();
  await userEvent.click(screen.getByRole('button', { name: 'Save and equip' }));
  expect(onSave).toHaveBeenCalledOnce();
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ id: 'user:felarx-saticron' }));
  expect(onOpenChange).toHaveBeenCalledWith(false);
});

it('can’t save till its stats make a riven, and cancels without saving', async () => {
  const { onSave, onOpenChange } = dialog();
  const save = screen.getByRole('button', { name: 'Save and equip' });
  expect(save.getAttribute('aria-disabled')).toBe('true');
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(onOpenChange).toHaveBeenCalledWith(false);
  expect(onSave).not.toHaveBeenCalled();
});

it('stays open and says what went wrong where saving does', async () => {
  const { onOpenChange } = dialog({
    onSave: () => Promise.resolve(['No slot is free: empty one, then equip it from Your rivens']),
  });
  await typeRiven();
  await userEvent.click(screen.getByRole('button', { name: 'Save and equip' }));
  expect((await screen.findByRole('alert')).textContent).toContain('No slot is free');
  expect(onOpenChange).not.toHaveBeenCalled();
});

it('lists the user’s rivens, to equip or, once confirmed, delete', async () => {
  const { onEquip, onDelete } = dialog();
  const riven = screen.getByRole('listitem', { name: 'Felarx Critatis' });
  await userEvent.click(within(riven).getByRole('button', { name: 'Equip' }));
  expect(onEquip).toHaveBeenCalledWith('user:felarx-critatis');
  await userEvent.click(within(riven).getByRole('button', { name: 'Delete' }));
  const confirm = screen.getByRole('alertdialog', { name: 'Delete Felarx Critatis?' });
  await userEvent.click(within(confirm).getByRole('button', { name: 'Delete riven' }));
  expect(onDelete).toHaveBeenCalledWith('user:felarx-critatis');
});

it('imports a file of items, and says why it can’t', async () => {
  const onImport = vi.fn(() => Promise.resolve(['Not JSON: Unexpected token']));
  dialog({ rivens: [], onImport });
  expect(screen.getByText('None for this weapon yet.')).toBeTruthy();
  const input = document.querySelector<HTMLInputElement>('input[accept="application/json"]');
  if (input === null) throw new Error('No file input');
  await userEvent.upload(input, new File(['not json'], 'items.json', { type: 'application/json' }));
  expect(onImport).toHaveBeenCalledWith('not json');
  expect((await screen.findByRole('alert')).textContent).toBe('Not JSON: Unexpected token');
});

it('fills the form from a screenshot, and says to check it and that the card rounds (ABA-110)', async () => {
  const text = '+136.7% Multishot\n+110.1% Toxin\n-88.7% Critlcal Chance\n+50% Banana Peel';
  const readText = vi.fn(() => Promise.resolve(text));
  dialog({ readText });
  const input = document.querySelector<HTMLInputElement>('input[accept^="image/"]');
  if (input === null) throw new Error('No image input');
  const image = new File(['png'], 'riven.png', { type: 'image/png' });
  await userEvent.upload(input, image);
  expect(readText).toHaveBeenCalledWith(image);
  const note = await screen.findByRole('status');
  expect(note.textContent).toContain('Read 3 stats');
  expect(note.textContent).toContain('+136% may be +135.96%');
  expect(note.textContent).toContain('Not read: +50% Banana Peel.');
  expect(screen.getByRole('textbox', { name: 'Multishot' })).toHaveProperty('value', '136.7%');
  expect(screen.getAllByText('-88.7% Critical Chance')).toHaveLength(1);
});

it('says when a screenshot holds no riven stats', async () => {
  dialog({ readText: () => Promise.resolve('Arsenal\nPrimary') });
  const input = document.querySelector<HTMLInputElement>('input[accept^="image/"]');
  if (input === null) throw new Error('No image input');
  await userEvent.upload(input, new File(['png'], 'arsenal.png', { type: 'image/png' }));
  expect(await screen.findByText('No riven stats in it: is it a riven’s card?')).toBeTruthy();
});
