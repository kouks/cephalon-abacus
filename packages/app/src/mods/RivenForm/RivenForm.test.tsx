import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';

import { library, weaponOf } from '@/testing/library';

import { EMPTY_DRAFT, type RivenDraft } from '../rivenDraft';
import { RivenForm } from './RivenForm';

type FormProps = { readonly start?: RivenDraft; readonly weapon?: string };

const Form = ({ start = EMPTY_DRAFT, weapon = 'soma-prime' }: FormProps) => {
  const [draft, setDraft] = useState(start);
  return (
    <RivenForm
      weapon={weaponOf(weapon)}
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
  await pickStat('Positive 1', 'Critical Chance', '180');
  await pickStat('Positive 2', 'Multishot', '110');
  expect(screen.getAllByText('+180% Critical Chance')).toHaveLength(1);
  expect(screen.getByText('Soma Saticron')).toBeTruthy();
});

it('asks to pick a stat, offers no None, and shows a value field only once one is picked', async () => {
  render(<Form />);
  expect(screen.getAllByPlaceholderText('Pick a stat')).toHaveLength(2);
  expect(screen.queryAllByRole('textbox')).toHaveLength(0);
  await userEvent.click(screen.getByRole('button', { name: /Positive 1/ }));
  expect(screen.queryByRole('option', { name: 'None' })).toBeNull();
  await userEvent.click(screen.getByRole('option', { name: 'Critical Chance' }));
  expect(screen.getByRole('textbox', { name: 'Critical Chance' })).toBeTruthy();
});

it('offers only the stats the weapon’s kind rolls, so Critical Chance shows once (ABA-469)', async () => {
  const offered = async (weapon: string) => {
    const { unmount } = render(<Form weapon={weapon} />);
    await userEvent.click(screen.getByRole('button', { name: /Positive 1/ }));
    const names = screen.getAllByRole('option').map((option) => option.textContent);
    unmount();
    return names;
  };
  const gun = await offered('soma-prime');
  expect(gun).toEqual(expect.arrayContaining(['Critical Chance', 'Fire Rate', 'Zoom']));
  for (const name of ['Critical Chance (x2 for Heavy Attacks)', 'Attack Speed', 'Range'])
    expect(gun).not.toContain(name);
  const melee = await offered('gram-prime');
  expect(melee).toEqual(
    expect.arrayContaining(['Critical Chance (x2 for Heavy Attacks)', 'Attack Speed', 'Range']),
  );
  for (const name of ['Critical Chance', 'Fire Rate', 'Zoom']) expect(melee).not.toContain(name);
});

it('shows what a stat rolls before its value is typed, with no mark till it is', async () => {
  render(<Form />);
  for (const [place, name] of [
    ['Positive 1', 'Critical Chance'],
    ['Positive 2', 'Multishot'],
  ] as const) {
    await userEvent.click(screen.getByRole('button', { name: new RegExp(place) }));
    await userEvent.click(screen.getByRole('option', { name }));
  }
  expect(screen.getAllByText('160.4%')).toHaveLength(1);
  expect(screen.getAllByText('117.6%')).toHaveLength(1);
  expect(screen.queryByRole('meter')).toBeNull();
});

it('says where each value sits in what it rolls, and when it is out of it', async () => {
  render(<Form />);
  await pickStat('Positive 1', 'Critical Chance', '150');
  await pickStat('Positive 2', 'Multishot', '110');
  const critChance = screen.getByRole('textbox', { name: 'Critical Chance' });
  expect(critChance.getAttribute('aria-invalid')).toBe('true');
  expect(screen.getAllByText('Out of range')).toHaveLength(2);
  const meter = screen.getByRole('meter', { name: 'Multishot, where it rolls' });
  expect(meter.getAttribute('aria-valuetext')).toBe('110%');
  expect(screen.getByText('96.2% to 117.6%')).toBeTruthy();
  const multishot = screen.getByRole('textbox', { name: 'Multishot' });
  await userEvent.clear(multishot);
  await userEvent.type(multishot, '120');
  await userEvent.tab();
  expect(screen.queryByRole('meter')).toBeNull();
  expect(multishot.getAttribute('aria-invalid')).toBe('true');
});

it('finds a stat by typing, under Base and Spliced, and a negative’s under neither (ABA-499)', async () => {
  render(<Form />);
  await userEvent.type(screen.getByRole('combobox', { name: 'Positive 1' }), 'vir');
  expect(screen.getAllByRole('option').map(({ textContent }) => textContent)).toEqual(['Viral']);
  await userEvent.click(screen.getByRole('option', { name: 'Viral' }));
  expect(screen.getByRole('textbox', { name: 'Viral' })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: /Positive 2/ }));
  expect(screen.getByRole('group', { name: 'Base' })).toBeTruthy();
  expect(screen.getByRole('group', { name: 'Spliced' })).toBeTruthy();
  await userEvent.keyboard('{Escape}');
  await userEvent.click(screen.getByRole('button', { name: 'Add a negative' }));
  await userEvent.click(screen.getByRole('button', { name: /Negative/ }));
  expect(screen.getAllByRole('option').length).toBeGreaterThan(0);
  expect(screen.queryByRole('group', { name: 'Base' })).toBeNull();
});

it('adds a negative under the positives, and takes it away again', async () => {
  render(<Form />);
  expect(screen.queryByRole('group', { name: 'Negative' })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Add a negative' }));
  expect(screen.getByRole('group', { name: 'Negative' })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Remove the negative' }));
  expect(screen.queryByRole('group', { name: 'Negative' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Add a negative' })).toBeTruthy();
});

it('takes a negative as its card shows it, whichever sign it is typed with', async () => {
  render(<Form />);
  await pickStat('Positive 1', 'Critical Chance', '180');
  await pickStat('Positive 2', 'Multishot', '110');
  await userEvent.click(screen.getByRole('button', { name: 'Add a negative' }));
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

it('gives a stat the engine leaves out no line', () => {
  const start = {
    positives: [
      { stat: 'damage', value: 1 },
      { stat: 'recoil', value: -0.5 },
    ],
  } as const;
  render(<Form start={start} />);
  expect(screen.queryByText(/leaves out/)).toBeNull();
});
