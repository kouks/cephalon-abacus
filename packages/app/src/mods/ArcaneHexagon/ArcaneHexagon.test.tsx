import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { moduleOf } from '@/testing/library';

import { ArcaneHexagon } from './ArcaneHexagon';

it('shows what the arcane gives at its rank, and says the stat', () => {
  const { rerender } = render(<ArcaneHexagon mod={moduleOf('primary-merciless')} />);
  expect(screen.getByRole('img', { name: '+360% damage' }).textContent).toBe('+360%');
  rerender(<ArcaneHexagon mod={moduleOf('primary-merciless')} rank={2} />);
  expect(screen.getByRole('img', { name: '+180% damage' })).toBeTruthy();
});

it('shows a mark alone where no one number says it', () => {
  render(<ArcaneHexagon mod={moduleOf('primary-plated-round')} />);
  expect(screen.getByRole('img', { name: 'Damage by magazine size' }).textContent).toBe('');
});

it('is nothing to a screen reader while empty', () => {
  render(<ArcaneHexagon />);
  expect(screen.queryByRole('img')).toBeNull();
});
