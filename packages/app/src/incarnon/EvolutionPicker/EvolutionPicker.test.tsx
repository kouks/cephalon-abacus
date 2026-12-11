import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { weaponOf } from '@/testing/library';

import { EvolutionPicker } from './EvolutionPicker';

const renderPicker = (weaponId = 'felarx', evolutions: readonly string[] = []) => {
  const handleEvolutions = vi.fn();
  render(
    <EvolutionPicker
      weapon={weaponOf(weaponId)}
      evolutions={evolutions}
      onEvolutionsChange={handleEvolutions}
    />,
  );
  return handleEvolutions;
};

const open = () => userEvent.click(screen.getByRole('button', { name: 'Show Incarnon' }));

it('starts folded to what is chosen, and opens by its button', async () => {
  renderPicker('felarx', ['felarx-devastating-attrition']);
  expect(screen.getByRole('region', { name: 'Incarnon' }).textContent).toContain(
    'Devastating Attrition',
  );
  expect(screen.queryByRole('radio')).toBeNull();
  await open();
  expect(screen.getByRole('button', { name: 'Hide Incarnon', expanded: true })).toBeTruthy();
  expect(screen.getByRole('radio', { name: 'Devastating Attrition', checked: true })).toBeTruthy();
});

it('says so while folded where none is chosen', () => {
  renderPicker();
  expect(screen.getByText('No evolutions chosen')).toBeTruthy();
});

it('shows the form and what the chosen evolution does', async () => {
  renderPicker('felarx', ['felarx-devastating-attrition']);
  await open();
  expect(screen.getByText('30 weak point hits fill it')).toBeTruthy();
  expect(screen.getByText('50% chance to deal +2000% damage on non-critical hits')).toBeTruthy();
  expect(screen.getAllByText('None chosen')).toHaveLength(3);
});

it('opens and chooses an evolution by keyboard, down a tier’s list, keeping the other tiers', async () => {
  const handleEvolutions = renderPicker('felarx', ['felarx-devastating-attrition']);
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  await userEvent.tab();
  await userEvent.keyboard('{ArrowDown}{ArrowDown} ');
  expect(handleEvolutions).toHaveBeenLastCalledWith([
    'felarx-devastating-attrition',
    'felarx-frictionless-flight',
  ]);
});

it('leaves a tier empty by pressing its choice again', async () => {
  const handleEvolutions = renderPicker('felarx', ['felarx-devastating-attrition']);
  await open();
  await userEvent.click(screen.getByRole('radio', { name: 'Devastating Attrition' }));
  expect(handleEvolutions).toHaveBeenLastCalledWith([]);
});

it('shows nothing for a weapon without a form', () => {
  renderPicker('soma-prime');
  expect(screen.queryByRole('region', { name: 'Incarnon' })).toBeNull();
});
