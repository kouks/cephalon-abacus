import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { Disclosure } from './Disclosure';

it('opens and closes with Enter', async () => {
  render(
    <Disclosure title="4 more factors at 1x">Body part, falloff, combo, attenuation</Disclosure>,
  );
  await userEvent.tab();
  const trigger = screen.getByRole('button', { name: '4 more factors at 1x' });
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
  await userEvent.keyboard('{Enter}');
  expect(trigger.getAttribute('aria-expanded')).toBe('true');
  expect(screen.getByText('Body part, falloff, combo, attenuation')).toBeDefined();
  await userEvent.keyboard('{Enter}');
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
});
