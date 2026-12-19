import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { ComboBox } from './ComboBox';

const OPTIONS = [
  { id: 'soma-prime', label: 'Soma Prime', section: 'Primary', badge: 'Rifle' },
  { id: 'hek', label: 'Hek', section: 'Primary', badge: 'Shotgun' },
  { id: 'lex-prime', label: 'Lex Prime', section: 'Secondary', badge: 'Pistol' },
];

it('filters as it is typed in, and picks with the arrow keys and Enter', async () => {
  const handleChange = vi.fn();
  render(<ComboBox label="Weapon" options={OPTIONS} onChange={handleChange} />);
  await userEvent.tab();
  await userEvent.keyboard('prime');
  const options = screen.getAllByRole('option').map((option) => option.textContent);
  expect(options).toEqual(['Soma PrimeRifle', 'Lex PrimePistol']);
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
  expect(handleChange).toHaveBeenLastCalledWith('lex-prime');
  expect(screen.getByRole<HTMLInputElement>('combobox').value).toBe('Lex Prime');
});

it('finds an option by its keywords too', async () => {
  render(
    <ComboBox
      label="Weapon"
      options={[...OPTIONS, { id: 'kohm', label: 'Kohm', keywords: 'shotgun' }]}
    />,
  );
  await userEvent.tab();
  await userEvent.keyboard('shotgun');
  expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Kohm']);
});

it('opens on Down with every option', async () => {
  render(<ComboBox label="Weapon" options={OPTIONS} />);
  await userEvent.tab();
  await userEvent.keyboard('{ArrowDown}');
  expect(screen.getAllByRole('option')).toHaveLength(3);
});

it('shuts and empties once it has picked where its value stays null, as where each pick adds', async () => {
  const handleChange = vi.fn();
  render(<ComboBox label="Weapon" options={OPTIONS} value={null} onChange={handleChange} />);
  const input = screen.getByRole<HTMLInputElement>('combobox');
  for (const id of ['hek', 'hek']) {
    await userEvent.type(input, id);
    await userEvent.click(screen.getByRole('option'));
    expect(handleChange).toHaveBeenLastCalledWith(id);
    expect(input.value).toBe('');
    expect(screen.queryByRole('listbox')).toBeNull();
  }
  expect(handleChange).toHaveBeenCalledTimes(2);
});
