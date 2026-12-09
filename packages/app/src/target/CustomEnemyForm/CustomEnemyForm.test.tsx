import type { Enemy } from '@abacus/data/schema/enemy';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { library } from '@/testing/library';

import { CustomEnemyForm } from './CustomEnemyForm';

it('saves an enemy of its own once named, by keyboard', async () => {
  const handleSave = vi.fn<(enemy: Enemy) => void>();
  render(<CustomEnemyForm library={library} gameVersion="44.1.4.1" onSave={handleSave} />);
  const save = screen.getByRole('button', { name: 'Save to my enemies' });
  save.focus();
  await userEvent.keyboard('{Enter}');
  expect(handleSave).not.toHaveBeenCalled();
  expect(save.getAttribute('aria-disabled')).toBe('true');

  await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'My Lancer');
  screen.getByRole('button', { name: 'Save to my enemies' }).focus();
  await userEvent.keyboard('{Enter}');
  expect(handleSave.mock.lastCall?.[0]).toMatchObject({
    id: 'user:my-lancer',
    name: 'My Lancer',
    faction: 'grineer',
    scalingProfile: 'grineer',
    baseHealth: 500,
    baseArmor: 300,
  });
});
