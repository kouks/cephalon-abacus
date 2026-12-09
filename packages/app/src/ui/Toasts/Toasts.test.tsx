import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { showToast } from '../toasts';
import { Toasts } from './Toasts';

it('announces a toast, which F6 reaches and its button dismisses', async () => {
  render(<Toasts />);
  act(() => {
    showToast({
      title: "Couldn't read the screenshot",
      description: 'Try one of the whole arsenal.',
      tone: 'error',
    });
  });
  const region = screen.getByRole('region', { name: '1 notification.' });
  expect(region.textContent).toContain("Couldn't read the screenshot");
  expect(screen.getByRole('alertdialog', { name: "Couldn't read the screenshot" })).toBeDefined();
  await userEvent.keyboard('{F6}');
  expect(region.contains(document.activeElement)).toBe(true);
  await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
  await waitFor(() => {
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});
