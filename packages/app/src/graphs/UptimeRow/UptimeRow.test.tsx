import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { UptimeRow } from './UptimeRow';

it('says the share of the fight it was on', () => {
  render(
    <UptimeRow
      label="Galvanized Hell"
      spans={[
        { t: 0, until: 2, share: 0 },
        { t: 2, until: 5, share: 0.5 },
        { t: 5, until: 12, share: 1 },
      ]}
      end={10}
    />,
  );
  expect(screen.getByText('80%')).toBeTruthy();
});

it('says its stacks on a band wide enough, and a notch where it was refreshed', () => {
  const { container } = render(
    <UptimeRow
      label="Galvanized Savvy"
      spans={[
        { t: 0, until: 0.1, share: 0.5, text: '1' },
        { t: 0.1, until: 10, share: 1, text: '2' },
      ]}
      notches={[4]}
      end={10}
    />,
  );
  expect(screen.getByRole('img', { name: 'Galvanized Savvy: up 100% of the window' })).toBeTruthy();
  expect(screen.queryByText('1')).toBeNull();
  expect(screen.getByText('2')).toBeTruthy();
  expect(container.querySelectorAll('[style*="left: 40%"]')).toHaveLength(1);
});
