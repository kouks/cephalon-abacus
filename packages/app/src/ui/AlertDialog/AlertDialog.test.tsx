import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { AlertDialog } from './AlertDialog';

const renderOpen = () => {
  const handleConfirm = vi.fn();
  const handleOpenChange = vi.fn();
  render(
    <AlertDialog
      title="Replace this build?"
      confirmLabel="Replace build"
      onConfirm={handleConfirm}
      isOpen
      onOpenChange={handleOpenChange}
      isDestructive
    >
      The screenshot's mods take the place of the ones in the build.
    </AlertDialog>,
  );
  return { handleConfirm, handleOpenChange };
};

it('is an alert dialog that starts on Cancel, so Enter does no harm', async () => {
  const { handleConfirm, handleOpenChange } = renderOpen();
  expect(screen.getByRole('alertdialog', { name: 'Replace this build?' })).toBeDefined();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
  await userEvent.keyboard('{Enter}');
  expect(handleConfirm).not.toHaveBeenCalled();
  expect(handleOpenChange).toHaveBeenCalledWith(false);
});

it('confirms with its button, and closes', async () => {
  const { handleConfirm, handleOpenChange } = renderOpen();
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  expect(handleConfirm).toHaveBeenCalledOnce();
  expect(handleOpenChange).toHaveBeenCalledWith(false);
});

it('closes on Escape without confirming', async () => {
  const { handleConfirm, handleOpenChange } = renderOpen();
  await userEvent.keyboard('{Escape}');
  expect(handleConfirm).not.toHaveBeenCalled();
  expect(handleOpenChange).toHaveBeenCalledWith(false);
});
