import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { library } from '@/testing/library';

import { BuffPicker } from './BuffPicker';

const renderPicker = (added: readonly string[] = []) => {
  const handlePick = vi.fn();
  render(<BuffPicker modules={[...library.modules.values()]} added={added} onPick={handlePick} />);
  return handlePick;
};

it('lists buffs in sections, those added left out', () => {
  renderPicker(['roar']);
  expect(screen.getByRole('group', { name: 'Warframe arcanes' })).toBeTruthy();
  expect(screen.getByRole('option', { name: 'Damage Blessing' })).toBeTruthy();
  expect(screen.queryByRole('option', { name: 'Roar' })).toBeNull();
});

it('finds a buff by name and adds it by keyboard', async () => {
  const handlePick = renderPicker();
  await userEvent.type(screen.getByRole('searchbox'), 'sonar');
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  expect(handlePick).toHaveBeenCalledWith('sonar');
});

it('says when nothing is found', async () => {
  renderPicker();
  await userEvent.type(screen.getByRole('searchbox'), 'serration');
  expect(screen.getByText('None is called "serration".')).toBeTruthy();
});
