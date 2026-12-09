import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Switch } from './Switch';

it('switches with Space', async () => {
  const handleChange = vi.fn();
  render(<Switch label="Aiming" defaultSelected onChange={handleChange} />);
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('switch', { name: 'Aiming' }));
  await userEvent.keyboard(' ');
  expect(handleChange).toHaveBeenLastCalledWith(false);
});

it('is disabled with its reason as its description', () => {
  render(<Switch label="Aiming" disabledReason="Melee weapons can't aim" />);
  const toggle = screen.getByRole<HTMLInputElement>('switch', { name: 'Aiming' });
  expect(toggle.disabled).toBe(true);
  expect(toggle.getAttribute('aria-describedby')).toContain(
    screen.getByText("Melee weapons can't aim").id,
  );
});
