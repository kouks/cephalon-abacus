import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Select } from './Select';

const OPTIONS = [
  { id: 'auto', label: 'Auto', section: 'Firing mode' },
  { id: 'burst', label: 'Burst', section: 'Firing mode', badge: 'Alt fire' },
  { id: 'grenade', label: 'Grenade', section: 'Explosion' },
];

it('opens with Enter, moves with the arrow keys and picks with Enter', async () => {
  const handleChange = vi.fn();
  render(<Select label="Attack" options={OPTIONS} defaultValue="auto" onChange={handleChange} />);
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  const listbox = screen.getByRole('listbox');
  expect(listbox.textContent).toContain('Firing mode');
  expect(listbox.textContent).toContain('Alt fire');
  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect(handleChange).toHaveBeenLastCalledWith('burst');
  expect(screen.queryByRole('listbox')).toBeNull();
});

it('closes with Escape, picking nothing', async () => {
  const handleChange = vi.fn();
  render(<Select label="Attack" options={OPTIONS} defaultValue="auto" onChange={handleChange} />);
  await userEvent.tab();
  await userEvent.keyboard('{ArrowDown}');
  expect(screen.getByRole('listbox')).toBeDefined();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(handleChange).not.toHaveBeenCalled();
});
