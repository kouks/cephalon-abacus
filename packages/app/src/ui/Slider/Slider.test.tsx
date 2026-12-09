import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Slider } from './Slider';

it('steps with the arrow keys and shows its value in its unit', async () => {
  const handleChange = vi.fn();
  render(
    <Slider
      label="Ability strength"
      defaultValue={1.45}
      minValue={0.5}
      maxValue={4}
      step={0.05}
      unit="percent"
      onChange={handleChange}
    />,
  );
  await userEvent.tab();
  await userEvent.keyboard('{ArrowRight}');
  expect(handleChange).toHaveBeenLastCalledWith(1.5);
  expect(screen.getByRole('status').textContent).toBe('150%');
  await userEvent.keyboard('{End}');
  expect(handleChange).toHaveBeenLastCalledWith(4);
});

it('is disabled with its reason, which its thumb points at', () => {
  render(
    <Slider label="Distance" minValue={0} maxValue={50} unit="metre" disabledReason="Hitscan" />,
  );
  const thumb = screen.getByRole<HTMLInputElement>('slider');
  expect(thumb.disabled).toBe(true);
  expect(thumb.getAttribute('aria-describedby')).toContain(screen.getByText('Hitscan').id);
});
