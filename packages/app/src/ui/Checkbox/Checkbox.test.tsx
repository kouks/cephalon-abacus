import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Checkbox } from './Checkbox';

it('toggles with Space', async () => {
  const handleChange = vi.fn();
  render(<Checkbox label="Roar" onChange={handleChange} />);
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: 'Roar' }));
  await userEvent.keyboard(' ');
  expect(handleChange).toHaveBeenLastCalledWith(true);
});

it('is disabled with its reason as its description', () => {
  render(<Checkbox label="Roar" disabledReason="Rhino isn't in the squad" />);
  const checkbox = screen.getByRole<HTMLInputElement>('checkbox', { name: 'Roar' });
  expect(checkbox.disabled).toBe(true);
  const note = screen.getByText("Rhino isn't in the squad");
  expect(checkbox.getAttribute('aria-describedby')).toContain(note.id);
});
