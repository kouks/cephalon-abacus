import type { Scenario } from '@abacus/data/schema/scenario';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { library, weaponOf } from '@/testing/library';
import { scenarioOf } from '@/testing/scenario';

import { CombatPanel } from './CombatPanel';

const renderPanel = (scenario: Scenario) => {
  const handleChange = vi.fn<(next: Scenario) => void>();
  render(
    <CombatPanel
      scenario={scenario}
      weapon={weaponOf(scenario.build.weaponId)}
      stances={[...library.stances.values()]}
      onChange={handleChange}
    />,
  );
  return handleChange;
};

const field = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name });

it('shows a gun aiming, and no melee rows', () => {
  renderPanel(scenarioOf({ weaponId: 'hek' }));
  expect(screen.getByRole('switch', { name: 'Aiming' })).toBeTruthy();
  expect(screen.queryByRole('textbox', { name: 'Combo' })).toBeNull();
  expect(screen.queryByRole('textbox', { name: 'Sniper combo' })).toBeNull();
  expect(screen.queryByRole('switch', { name: 'Swap to Incarnon form' })).toBeNull();
});

it('turns an Incarnon weapon’s form on, a field no other weapon has', async () => {
  const handleChange = renderPanel(scenarioOf({ weaponId: 'felarx' }));
  await userEvent.click(
    screen.getByRole('switch', { name: 'Swap to Incarnon form', checked: false }),
  );
  expect(handleChange.mock.lastCall?.[0].build.incarnonForm).toBe(true);
});

it('turns the form off, which drops it from the build', async () => {
  const handleChange = renderPanel(scenarioOf({ weaponId: 'felarx', incarnonForm: true }));
  await userEvent.click(
    screen.getByRole('switch', { name: 'Swap to Incarnon form', checked: true }),
  );
  expect(handleChange.mock.lastCall?.[0].build).not.toHaveProperty('incarnonForm');
});

it('writes ability strength by keyboard', async () => {
  const handleChange = renderPanel(scenarioOf({ weaponId: 'soma-prime' }));
  await userEvent.clear(field('Ability strength'));
  await userEvent.type(field('Ability strength'), '245{Enter}');
  expect(handleChange.mock.lastCall?.[0].build.abilityStrength).toBe(2.45);
});

it('says a combo as the game does, and sets it', async () => {
  const handleChange = renderPanel(scenarioOf({ weaponId: 'gram-prime', combo: 47 }));
  expect(screen.getByText('47 hits · 3x')).toBeTruthy();
  await userEvent.click(field('Combo'));
  await userEvent.keyboard('{ArrowUp}');
  expect(handleChange.mock.lastCall?.[0].build.combo).toBe(48);
});

it('says the input needs a stance first', () => {
  renderPanel(scenarioOf({ weaponId: 'gram-prime' }));
  expect(screen.getByText('Choose a stance first')).toBeTruthy();
});

it('turns aiming off, which drops the zoom', async () => {
  const handleChange = renderPanel(scenarioOf({ weaponId: 'vectis-prime', aiming: 6 }));
  expect(screen.getByText('0 hits · 1x')).toBeTruthy();
  await userEvent.click(screen.getByRole('switch', { name: 'Aiming' }));
  expect(handleChange.mock.lastCall?.[0].build).not.toHaveProperty('aiming');
});
