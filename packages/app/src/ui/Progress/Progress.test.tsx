import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { Progress } from './Progress';

it('says how many runs are done, of how many', () => {
  render(<Progress label="Monte Carlo runs" value={120} maxValue={200} />);
  const bar = screen.getByRole('progressbar', { name: 'Monte Carlo runs' });
  expect(bar.getAttribute('aria-valuetext')).toBe('120 of 200');
});

it('has no value while it is unknown', () => {
  render(<Progress label="Monte Carlo runs" maxValue={200} />);
  expect(screen.getByRole('progressbar').hasAttribute('aria-valuenow')).toBe(false);
});
