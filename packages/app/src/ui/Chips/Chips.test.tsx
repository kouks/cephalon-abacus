import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Chips } from './Chips';

const ITEMS = [
  { id: 'roar', label: 'Roar' },
  { id: 'eclipse', label: 'Eclipse' },
];

it('removes the focused chip with Delete, and moves along with the arrow keys', async () => {
  const handleRemove = vi.fn();
  render(<Chips label="Buffs" items={ITEMS} onRemove={handleRemove} />);
  await userEvent.tab();
  await userEvent.keyboard('{ArrowRight}');
  expect(document.activeElement?.textContent).toBe('Eclipse');
  await userEvent.keyboard('{Delete}');
  expect(handleRemove).toHaveBeenCalledWith('eclipse');
});

it('removes a chip with its button', async () => {
  const handleRemove = vi.fn();
  render(<Chips label="Buffs" items={ITEMS} onRemove={handleRemove} />);
  await userEvent.click(screen.getByRole('button', { name: 'Remove Roar' }));
  expect(handleRemove).toHaveBeenCalledWith('roar');
});
