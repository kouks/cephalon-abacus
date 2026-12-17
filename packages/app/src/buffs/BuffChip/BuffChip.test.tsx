import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { moduleOf } from '@/testing/library';

import { BuffChip } from './BuffChip';

const renderChip = (id: string, abilityStrength?: number) => {
  const handleStrength = vi.fn();
  const handleRemove = vi.fn();
  const handleElement = vi.fn();
  render(
    <BuffChip
      module={moduleOf(id)}
      playerStrength={2}
      {...(abilityStrength !== undefined && { abilityStrength })}
      element="viral"
      onStrengthChange={handleStrength}
      onElementChange={handleElement}
      onRemove={handleRemove}
    />,
  );
  return { handleStrength, handleRemove, handleElement };
};

it('says what a buff gives at the player strength, locked until overridden', () => {
  renderChip('roar');
  expect(screen.getByText('+100% faction damage')).toBeTruthy();
  const field = screen.getByRole<HTMLInputElement>('textbox', { name: "Caster's strength" });
  expect(field.value).toBe('200%');
  expect(field.disabled).toBe(true);
  expect(screen.getByRole<HTMLInputElement>('switch', { name: 'Override' }).checked).toBe(false);
});

it('starts an override at the player strength, by keyboard', async () => {
  const { handleStrength } = renderChip('roar');
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('switch', { name: 'Override' }));
  await userEvent.keyboard(' ');
  expect(handleStrength).toHaveBeenLastCalledWith(2);
});

it('takes a squadmate strength by keyboard, once overridden', async () => {
  const { handleStrength } = renderChip('roar', 2);
  expect(screen.getByRole<HTMLInputElement>('switch', { name: 'Override' }).checked).toBe(true);
  const field = screen.getByRole('textbox', { name: "Caster's strength" });
  await userEvent.clear(field);
  await userEvent.type(field, '300{Enter}');
  expect(handleStrength).toHaveBeenLastCalledWith(3);
});

it('goes back to the player strength once cleared or switched off', async () => {
  const { handleStrength } = renderChip('roar', 3);
  expect(screen.getByText('+150% faction damage')).toBeTruthy();
  const field = screen.getByRole('textbox', { name: "Caster's strength" });
  await userEvent.clear(field);
  await userEvent.tab();
  expect(handleStrength).toHaveBeenLastCalledWith(undefined);
  handleStrength.mockClear();
  await userEvent.click(screen.getByRole('switch', { name: 'Override' }));
  expect(handleStrength).toHaveBeenLastCalledWith(undefined);
});

it('has no strength where the buff does not scale', () => {
  renderChip('damage-blessing');
  expect(screen.queryByRole('textbox')).toBeNull();
});

it('removes it by keyboard', async () => {
  const { handleRemove } = renderChip('damage-blessing');
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  expect(handleRemove).toHaveBeenCalledOnce();
  expect(screen.getByRole('group', { name: 'Damage Blessing' })).toBeTruthy();
});

it('says the element picked, and takes another, where its caster picks one', async () => {
  const { handleElement } = renderChip('resupply');
  expect(screen.getByRole('group', { name: 'Resupply' }).textContent).toContain('+50% as Viral');
  await userEvent.click(screen.getByRole('button', { name: /Element$/ }));
  await userEvent.click(screen.getByRole('option', { name: 'Corrosive' }));
  expect(handleElement).toHaveBeenLastCalledWith('corrosive');
});

it('has no element where its caster picks none', () => {
  renderChip('roar');
  expect(screen.queryByRole('button', { name: /Element$/ })).toBeNull();
});

it('reloads by casting Resupply, and takes it back by keyboard', async () => {
  const handleReload = vi.fn();
  render(
    <BuffChip
      module={moduleOf('resupply')}
      playerStrength={1}
      element="viral"
      reload={{ label: 'Reload using Resupply', isSelected: true, onChange: handleReload }}
      onStrengthChange={vi.fn()}
      onElementChange={vi.fn()}
      onRemove={vi.fn()}
    />,
  );
  const toggle = screen.getByRole('switch', { name: 'Reload using Resupply' });
  expect(toggle).toHaveProperty('checked', true);
  toggle.focus();
  await userEvent.keyboard(' ');
  expect(handleReload).toHaveBeenLastCalledWith(false);
});

it('has no reload switch where a reload clears nothing', () => {
  renderChip('toxic-lash');
  expect(screen.queryByRole('switch', { name: /^Reload/ })).toBeNull();
});
