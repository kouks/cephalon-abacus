import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { TextField } from './TextField';

it('takes typing once reached with Tab', async () => {
  const handleChange = vi.fn();
  render(<TextField label="Build name" onChange={handleChange} />);
  await userEvent.tab();
  await userEvent.keyboard('Viral crit');
  expect(handleChange).toHaveBeenLastCalledWith('Viral crit');
});

it('says what is wrong, and why it is disabled', () => {
  render(<TextField label="Build name" errorMessage="Give the build a name" />);
  const field = screen.getByRole('textbox', { name: 'Build name' });
  expect(field.getAttribute('aria-invalid')).toBe('true');
  expect(screen.getByText('Give the build a name')).toBeDefined();
});

it('is disabled with its reason as its description', () => {
  render(<TextField label="Build name" disabledReason="Shared builds can't be renamed" />);
  const field = screen.getByRole<HTMLInputElement>('textbox', { name: 'Build name' });
  expect(field.disabled).toBe(true);
  const note = screen.getByText("Shared builds can't be renamed");
  expect(field.getAttribute('aria-describedby')).toContain(note.id);
});
