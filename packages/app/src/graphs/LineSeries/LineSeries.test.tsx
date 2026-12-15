import { render } from '@testing-library/react';
import { expect, it } from 'vitest';

import { LineSeries } from './LineSeries';

it('draws steps: each value holds until the next, then to the end', () => {
  render(
    <LineSeries
      points={[
        { t: 0, value: 100 },
        { t: 5, value: 50 },
      ]}
      end={10}
      most={100}
      color="white"
    />,
  );
  expect(document.querySelector('polyline')?.getAttribute('points')).toBe(
    '0.00,0.00 500.00,0.00 500.00,50.00 1000.00,50.00',
  );
});

it('stops where it is told to, short of the end', () => {
  render(
    <LineSeries
      points={[
        { t: 0, value: 100 },
        { t: 4, value: 0 },
        { t: 8, value: 0 },
      ]}
      end={10}
      until={4}
      most={100}
      color="white"
    />,
  );
  expect(document.querySelector('polyline')?.getAttribute('points')).toBe(
    '0.00,0.00 400.00,0.00 400.00,100.00 400.00,100.00',
  );
});
