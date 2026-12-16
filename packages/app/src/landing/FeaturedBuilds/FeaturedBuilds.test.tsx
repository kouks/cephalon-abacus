import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { FEATURED } from '@/testing/featured';

import { FeaturedBuilds } from './FeaturedBuilds';

it('shows a card for each kept build, its name a link to its build (ABA-497)', () => {
  render(<FeaturedBuilds builds={FEATURED} />);
  const strip = screen.getByRole('region', { name: 'Featured builds' });
  const links = within(strip).getAllByRole('link');
  expect(links.map((link) => link.textContent)).toEqual([
    'Felarx · Viral crit',
    'Torid',
    'Kuva Nukor · Status',
  ]);
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    '/share#felarx',
    '/share#torid',
    '/share#kuva-nukor',
  ]);
});

it('shows a card’s target, numbers and eight slots, the empty ones too', () => {
  render(<FeaturedBuilds builds={FEATURED.slice(1, 2)} />);
  const link = screen.getByRole('link', { name: 'Torid' });
  expect(link.parentElement?.tagName).toBe('H3');
  const card = must(link.closest('li'), 'Its card');
  expect(within(card).getByText('Grineer Heavy Gunner · level 200 · Steel Path')).toBeTruthy();
  expect(within(card).getByText('4,812,340')).toBeTruthy();
  expect(within(card).getByText('1.42 s')).toBeTruthy();
  const mods = within(card).getByRole('list', { name: 'Mods' });
  expect(within(mods).getAllByRole('listitem')).toHaveLength(8);
  expect(within(mods).getAllByText('Empty')).toHaveLength(4);
});

it('is no strip at all with no featured builds', () => {
  const { container } = render(<FeaturedBuilds builds={[]} />);
  expect(container.innerHTML).toBe('');
});
