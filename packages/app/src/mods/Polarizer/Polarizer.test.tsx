import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Polarizer } from './Polarizer';

it('polarizes a slot by keyboard, and closes', async () => {
  const onChange = vi.fn();
  render(<Polarizer slotLabel="Slot 2" polarity="madurai" onChange={onChange} />);
  await userEvent.tab();
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Polarize Slot 2, now Madurai' }),
  );
  await userEvent.keyboard('{Enter}');
  expect(screen.getByRole('dialog', { name: 'Polarity of Slot 2' })).toBeTruthy();
  expect(screen.getByRole('radio', { name: 'Madurai' }).getAttribute('aria-checked')).toBe('true');
  screen.getByRole('radio', { name: 'Naramon' }).focus();
  await userEvent.keyboard('{Enter}');
  expect(onChange).toHaveBeenCalledWith('naramon');
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('takes a polarity away', async () => {
  const onChange = vi.fn();
  render(<Polarizer slotLabel="Exilus" polarity={undefined} onChange={onChange} />);
  await userEvent.click(screen.getByRole('button', { name: 'Polarize Exilus, now none' }));
  expect(screen.getByRole('radio', { name: 'No polarity' }).getAttribute('aria-checked')).toBe(
    'true',
  );
  await userEvent.click(screen.getByRole('radio', { name: 'Vazarin' }));
  expect(onChange).toHaveBeenCalledWith('vazarin');
});

it('gives a slot Omni Forma’s Universal polarity', async () => {
  const onChange = vi.fn();
  render(<Polarizer slotLabel="Slot 1" polarity={undefined} onChange={onChange} />);
  await userEvent.click(screen.getByRole('button', { name: 'Polarize Slot 1, now none' }));
  await userEvent.click(screen.getByRole('radio', { name: 'Universal' }));
  expect(onChange).toHaveBeenCalledWith('universal');
});
