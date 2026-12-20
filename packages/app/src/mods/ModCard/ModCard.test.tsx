import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { moduleOf } from '@/testing/library';

import { ModCard } from './ModCard';

const PAIR = { pieces: 2, boost: 0.25 };

it('shows its numbers at its rank (ABA-546)', () => {
  render(<ModCard mod={moduleOf('serration')} rank={5} />);
  expect(screen.getByText('+90% Damage')).toBeTruthy();
});

it('shows Sacrificial Pressure at its own numbers without Sacrificial Steel', () => {
  render(<ModCard mod={moduleOf('sacrificial-pressure')} set={{ ...PAIR, equipped: 1 }} />);
  expect(screen.getByText('+110% Melee Damage')).toBeTruthy();
  expect(screen.getByText('x1.33 Damage to Sentients')).toBeTruthy();
});

it('shows Sacrificial Pressure 25% stronger with Sacrificial Steel (ABA-514)', () => {
  render(<ModCard mod={moduleOf('sacrificial-pressure')} set={{ ...PAIR, equipped: 2 }} />);
  expect(screen.getByText('+137.5% Melee Damage')).toBeTruthy();
  expect(screen.getByText('x1.41 Damage to Sentients')).toBeTruthy();
});

it('says what it adds to DPS, and fades it while its build’s gains are fought (ABA-462)', () => {
  const { rerender } = render(<ModCard mod={moduleOf('serration')} gain="+12.4%" />);
  expect(screen.getByText(/vs without it$/).textContent).toBe(' vs without it');
  rerender(<ModCard mod={moduleOf('serration')} gain="+12.4%" isGainPending />);
  screen.getByText('+12.4%', { exact: false });
  screen.getByText(', being worked out again', { exact: false });
  rerender(<ModCard mod={moduleOf('serration')} isGainPending />);
  screen.getByText('being worked out');
  rerender(<ModCard mod={moduleOf('serration')} />);
  expect(screen.queryByText('DPS')).toBeNull();
});

it('shows an arcane as what it gives, with no drain (ABA-237)', () => {
  render(<ModCard mod={moduleOf('primary-merciless')} rank={2} gain="+31%" />);
  expect(screen.getByRole('img', { name: '+180% damage' })).toBeTruthy();
  expect(screen.getByRole('img', { name: 'Rank 2 of 5' })).toBeTruthy();
  expect(screen.getByText('On Kill')).toBeTruthy();
  expect(screen.getByText('+31%', { exact: false })).toBeTruthy();
  expect(screen.queryByText('Drain')).toBeNull();
});
