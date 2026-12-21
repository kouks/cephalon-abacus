import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import { Button } from '../Button/Button';
import { defined } from '../props';
import { Dialog } from './Dialog';

const Opener = () => {
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <Button onPress={() => setOpen(true)}>Change target</Button>
      <Dialog title="Target" isOpen={isOpen} onOpenChange={setOpen}>
        <input aria-label="Level" />
      </Dialog>
    </>
  );
};

it('takes focus when it opens, keeps Tab inside, and gives focus back on Escape', async () => {
  render(<Opener />);
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  const dialog = screen.getByRole('dialog', { name: 'Target' });
  expect(dialog.contains(document.activeElement)).toBe(true);
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Level' }));
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
  // React Aria gives focus back a frame after the dialog goes.
  await waitFor(() => {
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Change target' }));
  });
});

it('closes with its close button', async () => {
  render(<Opener />);
  await userEvent.click(screen.getByRole('button', { name: 'Change target' }));
  await userEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});

it.each([
  ['closes', undefined, 1],
  ['stays, where it isn’t dismissable,', false, 0],
])('%s on a press outside', async (_, isDismissable, times) => {
  const onOpenChange = vi.fn();
  render(
    <Dialog title="Target" isOpen onOpenChange={onOpenChange} {...defined({ isDismissable })}>
      Its body
    </Dialog>,
  );
  await userEvent.click(document.body);
  expect(onOpenChange).toHaveBeenCalledTimes(times);
});
