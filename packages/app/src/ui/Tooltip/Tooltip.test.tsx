import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { Button } from '../Button/Button';
import { Tooltip } from './Tooltip';

it('opens on keyboard focus, describes its control, and closes on Escape', async () => {
  render(
    <Tooltip content="Draws a new sample run">
      <Button>Re-roll</Button>
    </Tooltip>,
  );
  await userEvent.tab();
  const tooltip = screen.getByRole('tooltip');
  expect(tooltip.textContent).toBe('Draws a new sample run');
  expect(screen.getByRole('button').getAttribute('aria-describedby')).toBe(tooltip.id);
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('tooltip')).toBeNull();
});
