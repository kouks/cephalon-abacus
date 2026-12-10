import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { NumberField } from './NumberField';

it('steps with the arrow keys', async () => {
  const handleChange = vi.fn();
  render(<NumberField label="Level" defaultValue={165} onChange={handleChange} />);
  await userEvent.tab();
  await userEvent.keyboard('{ArrowUp}');
  expect(handleChange).toHaveBeenLastCalledWith(166);
  await userEvent.keyboard('{ArrowDown}{ArrowDown}');
  expect(handleChange).toHaveBeenLastCalledWith(164);
});

it('shows a percentage as one and reads typing back as a fraction', async () => {
  const handleChange = vi.fn();
  render(
    <NumberField
      label="Status chance"
      defaultValue={0.285}
      unit="percent"
      onChange={handleChange}
    />,
  );
  const field = screen.getByRole<HTMLInputElement>('textbox', { name: 'Status chance' });
  expect(field.value).toBe('28.5%');
  await userEvent.clear(field);
  await userEvent.type(field, '40{Enter}');
  expect(handleChange).toHaveBeenLastCalledWith(0.4);
});

it('names its unit to screen readers', () => {
  render(<NumberField label="Range" defaultValue={12} unit="metre" />);
  expect(screen.getByRole('textbox', { name: 'Range (metres)' })).toBeDefined();
});

it('keeps a label inside the box as its name, and a click on it focuses the value', async () => {
  render(<NumberField label="Runs" defaultValue={200} isLabelInside />);
  const runs = screen.getByRole('textbox', { name: 'Runs' });
  await userEvent.click(screen.getByText('Runs'));
  expect(document.activeElement).toBe(runs);
});
