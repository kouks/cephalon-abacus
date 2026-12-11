import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { weaponOf } from '@/testing/library';

import { EvolutionPicker } from './EvolutionPicker';

const renderPicker = (weaponId = 'felarx', evolutions: readonly string[] = []) => {
  const handleEvolutions = vi.fn();
  const handleForm = vi.fn();
  render(
    <EvolutionPicker
      weapon={weaponOf(weaponId)}
      evolutions={evolutions}
      isFormUsed
      onEvolutionsChange={handleEvolutions}
      onFormChange={handleForm}
    />,
  );
  return { handleEvolutions, handleForm };
};

it('shows the form and what the chosen evolution does', () => {
  renderPicker('felarx', ['felarx-devastating-attrition']);
  expect(screen.getByRole('region', { name: 'Incarnon' })).toBeTruthy();
  expect(screen.getByText('30 weak point hits fill it')).toBeTruthy();
  expect(screen.getByText('50% chance to deal +2000% damage on non-critical hits')).toBeTruthy();
  expect(screen.getAllByText('None chosen')).toHaveLength(3);
});

it('chooses an evolution by keyboard, down a tier’s list, keeping the other tiers', async () => {
  const { handleEvolutions } = renderPicker('felarx', ['felarx-devastating-attrition']);
  await userEvent.click(screen.getByRole('switch'));
  await userEvent.tab();
  await userEvent.keyboard('{ArrowDown}{ArrowDown} ');
  expect(handleEvolutions).toHaveBeenLastCalledWith([
    'felarx-devastating-attrition',
    'felarx-frictionless-flight',
  ]);
});

it('leaves a tier empty by pressing its choice again', async () => {
  const { handleEvolutions } = renderPicker('felarx', ['felarx-devastating-attrition']);
  await userEvent.click(screen.getByRole('radio', { name: 'Devastating Attrition' }));
  expect(handleEvolutions).toHaveBeenLastCalledWith([]);
});

it('turns the form off', async () => {
  const { handleForm } = renderPicker();
  await userEvent.click(screen.getByRole('switch', { name: 'Use form in fight' }));
  expect(handleForm).toHaveBeenCalledWith(false);
});

it('shows nothing for a weapon without a form', () => {
  renderPicker('soma-prime');
  expect(screen.queryByRole('region', { name: 'Incarnon' })).toBeNull();
});
