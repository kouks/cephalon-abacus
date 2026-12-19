import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';

import type { Formed } from '@abacus/data/schema/group';

import { GROUP } from '@/testing/group';
import { library } from '@/testing/library';
import { lancerFight } from '@/testing/results';

import { formedIn, problemsOf, withGroup } from '../group';
import { RosterColumn } from './RosterColumn';

const Setup = ({ group }: { readonly group: Formed }) => {
  const [scenario, setScenario] = useState(() => withGroup(lancerFight, group, library));
  const now = formedIn(scenario) ?? group;
  return (
    <RosterColumn
      group={now}
      scenario={scenario}
      library={library}
      onChange={setScenario}
      problems={problemsOf(now, library)}
    />
  );
};

const field = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name });
const type = async (name: string, text: string) => {
  await userEvent.clear(field(name));
  await userEvent.type(field(name), `${text}{Enter}`);
};
/** The total row's share and count. */
const totals = () =>
  within(screen.getByRole('row', { name: /^18 enemies/ }))
    .getAllByRole('cell')
    .slice(0, 2)
    .map(({ textContent }) => textContent);

it('shows each kind’s share or count, and muted what a share comes to', () => {
  render(<Setup group={GROUP} />);
  expect(field('Count of Heavy Gunner Eximus').value).toBe('2');
  expect(field('Share of Heavy Gunner Eximus').value).toBe('');
  expect(field('Share of Lancer').value).toBe('70%');
  expect(field('Count of Lancer').value).toBe('');
  expect(field('Count of Lancer').placeholder).toBe('11');
  expect(screen.getByRole('rowheader', { name: /^Bombard, heavy\s*EHP [\d,]+$/ })).toBeTruthy();
  expect(totals()).toEqual(['100%', '18']);
  expect(screen.queryByRole('alert')).toBeNull();
});

it('empties the share as a count is typed, and the count as a share is', async () => {
  render(<Setup group={GROUP} />);
  await type('Count of Bombard', '5');
  expect(field('Share of Bombard').value).toBe('');
  expect(field('Count of Bombard').value).toBe('5');
  await type('Share of Bombard', '30');
  expect(field('Share of Bombard').value).toBe('30%');
  expect(field('Count of Bombard').value).toBe('');
});

it('says what doesn’t add up, and marks the count that comes to none', async () => {
  render(<Setup group={GROUP} />);
  await type('Share of Bombard', '1');
  const errors = within(screen.getByRole('alert')).getAllByText(/./, { selector: 'p' });
  expect(errors.map(({ textContent }) => textContent)).toEqual([
    'Shares add up to 71%, not 100%',
    'Bombard’s 1% comes to no enemies',
  ]);
  expect(field('Count of Bombard').getAttribute('aria-invalid')).toBe('true');
  expect(totals()).toEqual(['71%', '13']);
});

it('adds an enemy by name with a count of 1, once, and takes one out', async () => {
  render(<Setup group={GROUP} />);
  const search = screen.getByRole<HTMLInputElement>('combobox', { name: 'Add an enemy' });
  await userEvent.type(search, 'kuva bombard');
  await userEvent.click(screen.getByRole('option', { name: 'Kuva Bombard' }));
  expect(field('Count of Kuva Bombard').value).toBe('1');
  expect(search.value).toBe('');
  expect(screen.queryByRole('listbox')).toBeNull();
  await userEvent.type(search, 'kuva bombard');
  expect(screen.getAllByRole('option').map(({ textContent }) => textContent)).toEqual([
    'Kuva Bombard Eximus',
  ]);
  await userEvent.keyboard('{Escape}');
  await userEvent.click(screen.getByRole('button', { name: 'Remove Kuva Bombard' }));
  expect(screen.queryByRole('textbox', { name: 'Count of Kuva Bombard' })).toBeNull();
});

it('gives the whole group to the first enemy of an empty roster', async () => {
  render(<Setup group={{ ...GROUP, roster: [{ id: 'lancer', share: 1 }] }} />);
  await userEvent.click(screen.getByRole('button', { name: 'Remove Lancer' }));
  expect(screen.getByRole('alert').textContent).toBe('The group has no enemies');
  await userEvent.type(screen.getByRole('combobox', { name: 'Add an enemy' }), 'arid lancer');
  await userEvent.click(screen.getByRole('option', { name: 'Arid Lancer' }));
  expect(field('Share of Arid Lancer').value).toBe('100%');
  expect(screen.queryByRole('alert')).toBeNull();
});
