import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import type { Progenitor } from '@abacus/data/schema/progenitor';

import { weaponOf } from '@/testing/library';

import { valenceOptionsOf } from '../valence';
import { ValenceBonus } from './ValenceBonus';

const ELEMENT = 'Valence bonus, element';
const SHARE = 'Valence bonus, share of base damage';

const renderBonus = (weaponId: string, value?: Progenitor) => {
  const onChange = vi.fn<(progenitor: Progenitor | undefined) => void>();
  const options = valenceOptionsOf(weaponOf(weaponId));
  render(<ValenceBonus options={options} onChange={onChange} {...(value && { value })} />);
  return onChange;
};

const pick = async (label: string) => {
  await userEvent.click(screen.getByRole('button', { name: new RegExp(`${ELEMENT}$`) }));
  await userEvent.click(screen.getByRole('option', { name: label }));
};

it('starts at None, with no share, and an element picked starts at 60%', async () => {
  const onChange = renderBonus('kuva-hek');
  expect(screen.getByRole('group', { name: 'Valence bonus' })).toBeTruthy();
  expect(screen.queryByRole('textbox', { name: SHARE })).toBeNull();
  await pick('Cold');
  expect(onChange).toHaveBeenLastCalledWith({ element: 'cold', pct: 0.6 });
});

it('offers the seven elements, None first where the weapon has no bonus of its own', () => {
  const labels = (weaponId: string) =>
    valenceOptionsOf(weaponOf(weaponId)).map(({ label }) => label);
  const seven = ['Impact', 'Heat', 'Cold', 'Electricity', 'Toxin', 'Magnetic', 'Radiation'];
  expect(labels('kuva-hek')).toEqual(['None', ...seven]);
  expect(labels('kuva-nukor')).toEqual(seven);
});

it('writes a share from 25% to 60%, an element keeping it, and None taking the bonus off', async () => {
  const onChange = renderBonus('kuva-hek', { element: 'cold', pct: 0.42 });
  const share = screen.getByRole<HTMLInputElement>('textbox', { name: SHARE });
  expect(share.value).toBe('42%');
  await userEvent.clear(share);
  await userEvent.type(share, '80{Enter}');
  expect(onChange).toHaveBeenLastCalledWith({ element: 'cold', pct: 0.6 });
  await pick('Toxin');
  expect(onChange).toHaveBeenLastCalledWith({ element: 'toxin', pct: 0.42 });
  await pick('None');
  expect(onChange).toHaveBeenLastCalledWith(undefined);
});
