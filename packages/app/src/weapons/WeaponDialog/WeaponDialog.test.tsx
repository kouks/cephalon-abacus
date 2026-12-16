import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { library } from '@/testing/library';

import { WeaponDialog, type WeaponDialogProps } from './WeaponDialog';

const props = (overrides: Partial<WeaponDialogProps> = {}): WeaponDialogProps => ({
  title: 'Add build',
  weapons: [...library.weapons.values()],
  isOpen: true,
  onOpenChange: vi.fn(),
  onPick: vi.fn(),
  ...overrides,
});

const pick = async (weapon: string, option: string) => {
  await userEvent.type(screen.getByRole('combobox', { name: 'Weapon' }), weapon);
  await userEvent.click(screen.getByRole('option', { name: option }));
};

it('adds a build of the weapon picked, named after it, the header as its tab (ABA-488)', async () => {
  const shown = props({ place: 2 });
  render(<WeaponDialog {...shown} />);
  const add = () => screen.getByRole('button', { name: 'Add build' });
  await userEvent.click(add());
  expect(shown.onPick).not.toHaveBeenCalled();
  await pick('laetum', 'Laetum');
  expect(screen.getByText('C · Laetum')).toBeTruthy();
  await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Heat');
  expect(screen.getByText('C · Laetum · Heat')).toBeTruthy();
  await userEvent.click(add());
  expect(shown.onPick).toHaveBeenCalledWith('laetum', 'Heat');
});

it('names nothing where the build is there to change', async () => {
  const shown = props({ title: 'Change weapon' });
  render(<WeaponDialog {...shown} />);
  expect(screen.queryByRole('textbox', { name: 'Name' })).toBeNull();
  await pick('braton', 'Braton');
  expect(screen.queryByText(/· Braton/)).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Change weapon' }));
  expect(shown.onPick).toHaveBeenCalledWith('braton', '');
});

it('opens again with no name, whatever was typed before it closed', async () => {
  const shown = props({ place: 0 });
  const { rerender } = render(<WeaponDialog {...shown} />);
  await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Heat');
  rerender(<WeaponDialog {...shown} isOpen={false} />);
  rerender(<WeaponDialog {...shown} />);
  expect(screen.getByRole('textbox', { name: 'Name' })).toHaveProperty('value', '');
});
