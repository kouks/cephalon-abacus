import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { RadioGroup } from './RadioGroup';

const OPTIONS = [
  { id: 'overguard', label: 'Overguard' },
  { id: 'shield', label: 'Shields' },
  { id: 'health', label: 'Health' },
];

it('picks with the arrow keys, a stop in the tab order of its own', async () => {
  const handleChange = vi.fn();
  render(
    <RadioGroup label="Layer" options={OPTIONS} defaultValue="shield" onChange={handleChange} />,
  );
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Shields' }));
  await userEvent.keyboard('{ArrowDown}');
  expect(handleChange).toHaveBeenLastCalledWith('health');
  await userEvent.tab();
  expect(document.activeElement).toBe(document.body);
});

it('says what is wrong with it', () => {
  render(<RadioGroup label="Layer" options={OPTIONS} errorMessage="This enemy has no Overguard" />);
  expect(screen.getByRole('radiogroup').getAttribute('aria-invalid')).toBe('true');
  expect(screen.getByText('This enemy has no Overguard')).toBeDefined();
});
