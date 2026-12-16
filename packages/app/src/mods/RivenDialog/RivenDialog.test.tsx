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
    isOpen: true,
    onOpenChange: vi.fn(),
    onSave: vi.fn(() => Promise.resolve([])),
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
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ name: 'Felarx Saticron' }));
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

it('stays open and says at its foot what went wrong where saving does', async () => {
  const { onOpenChange } = dialog({
    onSave: () => Promise.resolve(['Saved, but no slot is free to equip it']),
  });
  await typeRiven();
  await userEvent.click(screen.getByRole('button', { name: 'Save and equip' }));
  const alert = screen.getByRole('alert');
  expect(await within(alert).findByText('Saved, but no slot is free to equip it')).toBeTruthy();
  expect(onOpenChange).not.toHaveBeenCalled();
});

it('closes as Cancel does and opens the riven manager on All rivens, with no rail (ABA-494)', async () => {
  const onAllRivens = vi.fn();
  const { onSave, onOpenChange } = dialog({ onAllRivens });
  expect(screen.queryByRole('grid')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Export' })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'All rivens' }));
  expect(onOpenChange).toHaveBeenCalledWith(false);
  expect(onAllRivens).toHaveBeenCalledOnce();
  expect(onSave).not.toHaveBeenCalled();
});

it('fills the form from a screenshot, its negative too, with no note (ABA-110, ABA-370)', async () => {
  const text = '+136.7% Multishot\n+110.1% Toxin\n-88.7% Critlcal Chance\n+50% Banana Peel';
  const readText = vi.fn(() => Promise.resolve(text));
  dialog({ readText });
  const input = document.querySelector<HTMLInputElement>('input[accept^="image/"]');
  if (input === null) throw new Error('No image input');
  const image = new File(['png'], 'riven.png', { type: 'image/png' });
  await userEvent.upload(input, image);
  expect(readText).toHaveBeenCalledWith(image);
  const multishot = await screen.findByRole('textbox', { name: 'Multishot' });
  expect(multishot).toHaveProperty('value', '136.7%');
  expect(screen.getByRole('group', { name: 'Negative' })).toBeTruthy();
  expect(screen.queryByRole('status')).toBeNull();
  expect(screen.queryByText(/Banana/)).toBeNull();
  expect(screen.getAllByText('-88.7% Critical Chance')).toHaveLength(1);
});

it('says when a screenshot holds no riven stats', async () => {
  dialog({ readText: () => Promise.resolve('Arsenal\nPrimary') });
  const input = document.querySelector<HTMLInputElement>('input[accept^="image/"]');
  if (input === null) throw new Error('No image input');
  await userEvent.upload(input, new File(['png'], 'arsenal.png', { type: 'image/png' }));
  expect(await screen.findByText('No riven stats in it: is it a riven’s card?')).toBeTruthy();
});

it('edits a riven: its form filled as saved, its builds named, and no All rivens (ABA-510)', async () => {
  const riven = { ...felarxRiven, polarity: 'madurai' as const };
  const { onSave } = dialog({ editing: { riven, builds: ['A · Felarx', 'C · Felarx crit'] } });
  const edit = screen.getByRole('dialog', { name: 'Edit riven' });
  expect(within(edit).getByText('On A · Felarx and C · Felarx crit')).toBeTruthy();
  expect(within(edit).queryByRole('button', { name: 'All rivens' })).toBeNull();
  expect(screen.getByRole('textbox', { name: 'Critical Chance' })).toHaveProperty(
    'value',
    '136.7%',
  );
  expect(screen.getByRole('textbox', { name: 'Multishot' })).toHaveProperty('value', '64%');
  expect(screen.getByRole('button', { name: /Madurai/ })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Save riven' }));
  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({ description: felarxRiven.description, polarity: 'madurai' }),
  );
});

it('leaves the polarity as it was where a screenshot fills the stats', async () => {
  const riven = { ...felarxRiven, polarity: 'naramon' as const };
  dialog({
    editing: { riven, builds: [] },
    readText: () => Promise.resolve('+90% Toxin\n+60% Multishot'),
  });
  expect(screen.queryByText(/^On /)).toBeNull();
  const input = document.querySelector<HTMLInputElement>('input[accept^="image/"]');
  if (input === null) throw new Error('No image input');
  await userEvent.upload(input, new File(['png'], 'riven.png', { type: 'image/png' }));
  expect(await screen.findByRole('textbox', { name: 'Toxin' })).toHaveProperty('value', '90%');
  expect(screen.queryByRole('textbox', { name: 'Critical Chance' })).toBeNull();
  expect(screen.getByRole('button', { name: /Naramon/ })).toBeTruthy();
});
