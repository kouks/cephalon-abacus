import { cloneAsUser } from '@abacus/data/load/userItems';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { weaponOf } from '@/testing/library';

import { WeaponPicker } from './WeaponPicker';

it("finds a weapon by its class, and picks the user's own by keyboard", async () => {
  const onChange = vi.fn();
  const weapons = ['soma-prime', 'hek', 'lex-prime'].map(weaponOf);
  render(<WeaponPicker weapons={[...weapons, cloneAsUser(weaponOf('hek'))]} onChange={onChange} />);
  await userEvent.tab();
  await userEvent.keyboard('shotgun');
  const options = screen.getAllByRole('option').map((option) => option.textContent);
  expect(options).toEqual(['Hek', 'HekYours']);
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
  expect(onChange).toHaveBeenLastCalledWith('user:hek');
});
