import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';

import { library } from '@/testing/library';

import { DEFAULT_BUILDS } from '../builds';
import { WeaponSection } from './WeaponSection';

it('opens the folded picker when a slot is pressed, for the kind of slot pressed', async () => {
  render(
    <WeaponSection
      library={library}
      build={must(DEFAULT_BUILDS.builds[0], 'A default build')}
      gains={new Map()}
      onChange={vi.fn()}
    />,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Hide mods' }));
  expect(screen.queryByRole('searchbox')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Add mod, Slot 2, empty' }));
  expect(screen.getByRole('searchbox', { name: 'Search mods' })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Hide mods' }));
  await userEvent.click(screen.getByRole('button', { name: /^Add arcane/ }));
  expect(screen.getByRole('searchbox', { name: 'Search arcanes' })).toBeTruthy();
});
