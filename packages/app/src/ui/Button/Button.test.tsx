import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Button } from './Button';

it('is pressed with Enter and Space', async () => {
  const handlePress = vi.fn();
  render(<Button onPress={handlePress}>Save build</Button>);
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Save build' }));
  await userEvent.keyboard('{Enter}');
  await userEvent.keyboard(' ');
  expect(handlePress).toHaveBeenCalledTimes(2);
});

it('stays focusable when disabled, does nothing, and says why', async () => {
  const handlePress = vi.fn();
  render(
    <Button onPress={handlePress} disabledReason="Nothing has changed since it was saved">
      Save build
    </Button>,
  );
  await userEvent.tab();
  const button = screen.getByRole('button', { name: 'Save build' });
  expect(document.activeElement).toBe(button);
  expect(button.getAttribute('aria-disabled')).toBe('true');
  await userEvent.keyboard('{Enter}');
  expect(handlePress).not.toHaveBeenCalled();
  expect(screen.getByRole('tooltip').textContent).toBe('Nothing has changed since it was saved');
});

it('names an icon alone by its label, and shows it as a tooltip on focus', async () => {
  render(<Button icon="chevronRight" label="Next shot" />);
  await userEvent.tab();
  expect(screen.getByRole('button', { name: 'Next shot' })).toBe(document.activeElement);
  expect(screen.getByRole('tooltip').textContent).toBe('Next shot');
});
