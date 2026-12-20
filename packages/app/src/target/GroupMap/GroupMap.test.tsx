import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { layoutIn } from '@/engine/groups';
import { GROUP } from '@/testing/group';
import { library } from '@/testing/library';

import { GroupMap } from './GroupMap';

it('says who is where, and what each mark is', () => {
  render(<GroupMap layout={layoutIn(GROUP, { distance: 10 }, library)} />);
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
  const { container } = render(
    <GroupMap layout={layoutIn(group, { distance: 20 }, library)} radius={5} />,
  );
  const labels = screen
    .getAllByText(/^\d+( m)?$/)
    .map((each) => [each.textContent, Number(each.getAttribute('x'))]);
  const [radius, ring] = circles(container);
  expect(labels.at(-1)).toEqual(['20 m', ring?.[0]]);
  // 5 m, a quarter of the way to the target.
  expect(radius?.[2]).toBeCloseTo(((ring?.[0] ?? 0) - Number(labels[0]?.[1])) / 4, 6);
  expect(radius?.slice(0, 2)).toEqual(ring?.slice(0, 2));
});

it('numbers a run’s enemies in the order they died, rings the one picked, and picks by a press (ABA-601)', async () => {
  const layout = layoutIn({ ...GROUP, count: 2 }, { distance: 10 }, library);
  const handlePick = vi.fn<(index: number) => void>();
  const enemies = [{ order: 1, isHollow: true }, { isHollow: false }];
  const map = (picked?: number) => (
    <GroupMap
      layout={layout}
      run={{ enemies, onPick: handlePick, ...(picked !== undefined && { picked }) }}
    />
  );
  const { container, rerender } = render(map());
  const legend = () =>
    within(screen.getByRole('list', { name: 'On the map' }))
      .getAllByRole('listitem')
      .map(({ textContent }) => textContent)
      .slice(-2);
  expect(legend()).toEqual(['Never the target', 'Numbered in the order they died']);
  await userEvent.click(screen.getByText('1'));
  expect(handlePick).toHaveBeenLastCalledWith(0);
  rerender(map(1));
  expect(legend()).toEqual(['Picked', 'Numbered in the order they died']);
  const ring = circles(container).find(([, , radius]) => radius === 9.5);
  const marks = [...container.querySelectorAll('[role="img"] g')];
  expect(marks[1]?.getAttribute('transform')).toBe(
    `translate(${String(ring?.[0])} ${String(ring?.[1])})`,
  );
});

it('leaves out the player and the distances from them where a melee weapon moves to each target (ABA-620)', () => {
  const praedos = { distance: 10, build: { weaponId: 'praedos' } };
  const { container } = render(<GroupMap layout={layoutIn(GROUP, praedos, library)} />);
  expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
    '18 enemies from above. You move to each target.',
  );
  const legend = within(screen.getByRole('list', { name: 'On the map' }));
  const entries = legend.getAllByRole('listitem').map(({ textContent }) => textContent);
  expect(entries[0]).toBe('2 Eximus');
  expect(entries.at(-1)).toBe('You move to each target');
  expect(container.querySelectorAll('[role="img"] > path')).toHaveLength(1);
});
