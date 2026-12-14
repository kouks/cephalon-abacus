import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { evaluateNow } from '@/engine/evaluateNow';
import { library, weaponOf } from '@/testing/library';

import { WeaponCard } from './WeaponCard';

/** The card of a bare weapon on the neutral dummy, at a firing mode. */
const renderCard = (weaponId: string, mode = 0) => {
  const { byAttack } = evaluateNow(
    {
      build: {
        weaponId,
        modules: [],
        conditionals: { all: 'on', overrides: [] },
        elementOrder: [],
      },
      enemy: { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] },
      aim: { head: 0, body: 1, missBy: 0 },
      distance: 10,
      duration: 20,
      mode: 'expected',
    },
    library,
  );
  render(
    <WeaponCard
      weapon={weaponOf(weaponId)}
      attacks={byAttack}
      attackId={byAttack[mode]?.attackId ?? ''}
      onAttackChange={vi.fn()}
    />,
  );
  return byAttack;
};

it('lists each firing mode’s stats under its name, the chosen first, in a box that scrolls (ABA-399)', async () => {
  const modes = renderCard('tiberon-prime', 1);
  expect(modes.map(({ name }) => name)).toEqual(['Burst', 'Semi-Auto', 'Auto']);
  const box = screen.getByRole('region', { name: 'Firing modes’ stats' });
  expect(
    within(box)
      .getAllByRole('heading', { level: 3 })
      .map(({ textContent }) => textContent),
  ).toEqual(['Semi-Auto', 'Burst', 'Auto']);
  expect(
    within(box)
      .getAllByRole('term')
      .filter(({ textContent }) => textContent === 'Fire rate'),
  ).toHaveLength(3);
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement).toBe(box);
});

it('keeps a weapon of one firing mode as it was: its stats alone, no box', () => {
  expect(renderCard('baza-prime')).toHaveLength(1);
  expect(screen.queryByRole('region')).toBeNull();
  expect(screen.queryByRole('heading')).toBeNull();
  expect(screen.getAllByRole('term').length).toBeGreaterThan(0);
});

it('lists a melee weapon’s attack speed, and no multishot, magazine or reload', () => {
  renderCard('gram-prime');
  expect(screen.getAllByText('Attack speed').length).toBeGreaterThan(0);
  for (const gunStat of ['Fire rate', 'Multishot', 'Magazine', 'Reload']) {
    expect(screen.queryByText(gunStat)).toBeNull();
  }
});

it('lists a gun’s fire rate and multishot', () => {
  renderCard('soma-prime');
  expect(screen.getAllByText('Fire rate').length).toBeGreaterThan(0);
  expect(screen.getAllByText('Multishot').length).toBeGreaterThan(0);
  expect(screen.queryByText('Attack speed')).toBeNull();
});
