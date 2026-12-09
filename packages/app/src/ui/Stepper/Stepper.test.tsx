import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Stepper } from './Stepper';

it('steps with the arrow keys, between none and its most', async () => {
  const handleChange = vi.fn();
  render(<Stepper label="Viral stacks" defaultValue={9} maxValue={10} onChange={handleChange} />);
  await userEvent.tab();
  await userEvent.keyboard('{ArrowUp}{ArrowUp}');
  expect(handleChange.mock.calls).toEqual([[10]]);
  await userEvent.keyboard('{Home}');
  expect(handleChange).toHaveBeenLastCalledWith(0);
});

it('steps with its buttons, which keep out of the tab order', async () => {
  const handleChange = vi.fn();
  render(<Stepper label="Viral stacks" defaultValue={3} maxValue={10} onChange={handleChange} />);
  const increase = screen.getByRole('button', { name: /Increase/ });
  await userEvent.click(increase);
  expect(handleChange).toHaveBeenLastCalledWith(4);
  expect(increase.tabIndex).toBe(-1);
  expect(screen.getByRole('button', { name: /Decrease/ }).tabIndex).toBe(-1);
});
