import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { library, weaponOf } from '@/testing/library';

import { RivenForm } from './RivenForm';

const soma = { weapon: weaponOf('soma-prime'), traits: library.rivens };

const pickStat = async (place: string, name: string, value: string) => {
  await userEvent.click(screen.getByRole('button', { name: new RegExp(place) }));
  await userEvent.click(screen.getByRole('option', { name }));
  await userEvent.type(screen.getByRole('textbox', { name }), value);
  await userEvent.tab();
};

it('names a riven by its rolls as it is typed in, and saves it at its rank', async () => {
  const onSave = vi.fn();
  render(<RivenForm {...soma} onSave={onSave} />);
  const save = () => screen.getByRole('button', { name: 'Save and equip' });
  expect(save().getAttribute('aria-disabled')).toBe('true');
  await pickStat('Stat 1', 'Critical Chance', '180');
  await pickStat('Stat 2', 'Multishot', '110');
  expect(screen.getAllByText('+180% Critical Chance')).toHaveLength(1);
  expect(screen.getByText('Soma Saticron')).toBeTruthy();
  await userEvent.click(save());
  expect(onSave).toHaveBeenCalledOnce();
  expect(onSave.mock.calls[0]?.[0]).toMatchObject({ id: 'user:soma-saticron' });
  expect(onSave.mock.calls[0]?.[1]).toBe(8);
});

it('says what each stat rolls for the weapon, and when a value is out of it', async () => {
  render(<RivenForm {...soma} onSave={vi.fn()} />);
  await pickStat('Stat 1', 'Critical Chance', '150');
  await pickStat('Stat 2', 'Multishot', '110');
  const critChance = screen.getByRole('textbox', { name: 'Critical Chance' });
  expect(critChance.getAttribute('aria-invalid')).toBe('true');
  expect(screen.getByText('Out of range. It rolls 160.4% to 196%')).toBeTruthy();
  expect(screen.getByText('It rolls 96.2% to 117.6%')).toBeTruthy();
  const multishot = screen.getByRole('textbox', { name: 'Multishot' });
  await userEvent.clear(multishot);
  await userEvent.type(multishot, '120');
  await userEvent.tab();
  expect(screen.getByText('Out of range. It rolls 96.2% to 117.6%')).toBeTruthy();
});

it('says what a riven leaves out', () => {
  render(
    <RivenForm
      {...soma}
      defaultValue={{
        name: 'Soma',
        rank: 8,
        stats: [{ stat: 'recoil', value: -0.5 }, {}, {}, {}, {}],
      }}
      onSave={vi.fn()}
    />,
  );
  expect(screen.getAllByText('Weapon Recoil: the engine leaves out recoil')).toHaveLength(1);
});
