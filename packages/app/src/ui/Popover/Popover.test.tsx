import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { Button } from '../Button/Button';
import { Popover } from './Popover';

it('opens from its button, and Escape closes it and gives focus back', async () => {
  render(
    <Popover trigger={<Button>Graph settings</Button>} label="Graph settings">
      <input aria-label="Title" />
    </Popover>,
  );
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  const dialog = screen.getByRole('dialog', { name: 'Graph settings' });
  expect(dialog.contains(document.activeElement)).toBe(true);
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
  await waitFor(() => {
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Graph settings' }));
  });
});
