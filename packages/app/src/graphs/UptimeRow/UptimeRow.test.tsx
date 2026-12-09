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
