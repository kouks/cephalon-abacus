import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';

import { library, weaponOf } from '@/testing/library';

import { EMPTY_DRAFT, type RivenDraft } from '../rivenDraft';
import { RivenForm } from './RivenForm';

const Form = ({ start = EMPTY_DRAFT }: { readonly start?: RivenDraft }) => {
  const [draft, setDraft] = useState(start);
  return (
    <RivenForm
      weapon={weaponOf('soma-prime')}
      traits={library.rivens}
      value={draft}
      onChange={setDraft}
    />
  );
};

const pickStat = async (place: string, name: string, value: string) => {
  await userEvent.click(screen.getByRole('button', { name: new RegExp(place) }));
  await userEvent.click(screen.getByRole('option', { name }));
  await userEvent.type(screen.getByRole('textbox', { name }), value);
  await userEvent.tab();
};

it('shows its card from the start, and names it by its rolls as they are typed', async () => {
  render(<Form />);
  expect(screen.getByText('Soma Riven')).toBeTruthy();
  expect(screen.getByText('Give it two positives')).toBeTruthy();
  await pickStat('Positive 1', 'Critical Chance', '180');
  await pickStat('Positive 2', 'Multishot', '110');
  expect(screen.getAllByText('+180% Critical Chance')).toHaveLength(1);
  expect(screen.getByText('Soma Saticron')).toBeTruthy();
  expect(screen.queryByText("Can't make it yet")).toBeNull();
});

it('says what each stat rolls for the weapon, and when a value is out of it', async () => {
  render(<Form />);
  await pickStat('Positive 1', 'Critical Chance', '150');
  await pickStat('Positive 2', 'Multishot', '110');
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

it('takes a negative as its card shows it, whichever sign it is typed with', async () => {
  render(<Form />);
  await pickStat('Positive 1', 'Critical Chance', '180');
  await pickStat('Positive 2', 'Multishot', '110');
  await pickStat('Negative', 'Toxin', '50');
  expect(screen.getByRole('textbox', { name: 'Toxin' })).toHaveProperty('value', '-50%');
  expect(screen.getByText((_, line) => line?.textContent === '-50% Toxin')).toBeTruthy();
});

it('adds a third positive, and takes it away again', async () => {
  render(<Form />);
  expect(screen.queryByRole('button', { name: /Positive 3/ })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Add a third' }));
  expect(screen.getByRole('button', { name: /Positive 3/ })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Remove the third' }));
  expect(screen.queryByRole('button', { name: /Positive 3/ })).toBeNull();
});

it('says what a riven leaves out', () => {
  const start = {
    positives: [
      { stat: 'damage', value: 1 },
      { stat: 'recoil', value: -0.5 },
    ],
    negative: {},
  } as const;
  render(<Form start={start} />);
  expect(screen.getAllByText('Weapon Recoil: the engine leaves out recoil')).toHaveLength(1);
});
