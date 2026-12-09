import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { ToggleButton } from './ToggleButton';

it('toggles with Space and Enter, and says it is pressed', async () => {
  const handleChange = vi.fn();
  render(
    <ToggleButton isSelected onChange={handleChange}>
      Steel Path
    </ToggleButton>,
  );
  await userEvent.tab();
  const toggle = screen.getByRole('button', { name: 'Steel Path' });
  expect(toggle.getAttribute('aria-pressed')).toBe('true');
  await userEvent.keyboard(' ');
  await userEvent.keyboard('{Enter}');
  expect(handleChange.mock.calls).toEqual([[false], [false]]);
});

it('stays focusable when disabled, and says why instead of toggling', async () => {
  const handleChange = vi.fn();
  render(
    <ToggleButton isSelected={false} onChange={handleChange} disabledReason="Only below level 100">
      Steel Path
    </ToggleButton>,
  );
  await userEvent.tab();
  await userEvent.keyboard(' ');
  expect(handleChange).not.toHaveBeenCalled();
  expect(screen.getByRole('tooltip').textContent).toBe('Only below level 100');
});
