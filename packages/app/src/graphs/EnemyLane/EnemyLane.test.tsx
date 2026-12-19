import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { EnemyLane, type EnemyLaneProps } from './EnemyLane';

const bombard: EnemyLaneProps = {
  ...{ name: 'Bombard 3', role: 'heavy', lasted: 10, end: 10 },
  stretches: [{ t: 2, until: 6 }],
  diedAt: 6,
};

/** The line, each bar, and the mark where it died, by their places. */
const drawn = () =>
  [...screen.getByRole('img').children].map((each) => {
    const { left, width } = each instanceof HTMLElement ? each.style : { left: '', width: '' };
    return width === '' ? left : `${left} ${width}`;
  });

it('draws how long it lived, when it was the target and where it died, and says so', () => {
  render(<EnemyLane {...bombard} />);
  expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
    'Bombard 3: the target from 2 s to 6 s, died at 6 s',
  );
  expect(drawn()).toEqual(['0% 60%', '20% 40%', '60%']);
});

it('draws what of it is in a window', () => {
  const { rerender } = render(<EnemyLane {...bombard} start={4} end={8} />);
  expect(drawn()).toEqual(['0% 50%', '0% 50%', '50%']);
  // It died before this one.
  rerender(<EnemyLane {...bombard} start={7} end={9} />);
  expect(drawn()).toEqual([]);
});

it('says an enemy that was never the target and lived', () => {
  render(<EnemyLane name="Lancer 1" role="fodder" isHollow lasted={10} end={10} stretches={[]} />);
  expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
    'Lancer 1: never the target, lived',
  );
  expect(drawn()).toEqual(['0% 100%']);
});
