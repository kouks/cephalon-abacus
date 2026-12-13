import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { library } from '@/testing/library';

import { BuffPicker } from './BuffPicker';

const renderPicker = (added: readonly string[] = []) => {
  const handleChange = vi.fn();
  render(
    <BuffPicker modules={[...library.modules.values()]} added={added} onChange={handleChange} />,
  );
  return handleChange;
};

const box = (name: string) => screen.getByRole<HTMLInputElement>('checkbox', { name });

it('lists every buff in sections, those in the fight ticked', () => {
  renderPicker(['roar']);
  const debuffs = screen.getByRole('group', { name: 'Debuffs' });
  expect(within(debuffs).getByRole('checkbox', { name: 'Sonar' })).toBeTruthy();
  expect(box('Roar').checked).toBe(true);
  expect(box('Damage Blessing').checked).toBe(false);
});

it('finds a buff by name and ticks it by keyboard', async () => {
  const handleChange = renderPicker();
  await userEvent.type(screen.getByRole('searchbox'), 'sonar');
  await userEvent.tab();
  await userEvent.keyboard(' ');
  expect(handleChange).toHaveBeenCalledWith('sonar', true);
});

it('unticks one in the fight, to take it out', async () => {
  const handleChange = renderPicker(['roar']);
  await userEvent.click(box('Roar'));
  expect(handleChange).toHaveBeenCalledWith('roar', false);
});

it('says when nothing is found', async () => {
  renderPicker();
  await userEvent.type(screen.getByRole('searchbox'), 'serration');
  expect(screen.getByText('None is called "serration".')).toBeTruthy();
});
