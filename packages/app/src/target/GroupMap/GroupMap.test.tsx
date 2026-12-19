import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';

import { layoutIn } from '@/engine/groups';
import { GROUP } from '@/testing/group';
import { library } from '@/testing/library';

import { GroupMap } from './GroupMap';

it('says who is where, and what each mark is', () => {
  render(<GroupMap layout={layoutIn(GROUP, 10, library)} />);
  expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
    '18 enemies from above, 10 to 30 m ahead of you. The first target is 15 m away.',
  );
  const legend = within(screen.getByRole('list', { name: 'On the map' }));
  expect(legend.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
    'You',
    '2 Eximus',
    '5 heavy',
    '11 others',
    'First target',
  ]);
});

const circles = (container: HTMLElement) =>
  [...(container.querySelector('[role="img"]')?.querySelectorAll('circle') ?? [])].map((each) =>
    ['cx', 'cy', 'r'].map((name) => Number(each.getAttribute(name))),
  );

it('draws what is ahead to the right by its scale, and density’s radius around the first target', () => {
  const group = { ...GROUP, count: 1, roster: [{ id: 'lancer', count: 1 }] };
  const { container } = render(<GroupMap layout={layoutIn(group, 20, library)} radius={5} />);
  const labels = screen
    .getAllByText(/^\d+( m)?$/)
    .map((each) => [each.textContent, Number(each.getAttribute('x'))]);
  const [radius, ring] = circles(container);
  expect(labels.at(-1)).toEqual(['20 m', ring?.[0]]);
  // 5 m, a quarter of the way to the target.
  expect(radius?.[2]).toBeCloseTo(((ring?.[0] ?? 0) - Number(labels[0]?.[1])) / 4, 6);
  expect(radius?.slice(0, 2)).toEqual(ring?.slice(0, 2));
});
