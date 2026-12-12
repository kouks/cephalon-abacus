import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { expect, it } from 'vitest';

import { DEFAULT_GRAPHS } from '@/sample/layout';
import { browserStorage, loadGraphs } from '@/sample/stored';

import { DEFAULT_BUILDS, labelBuild } from '../builds';
import { loadBuilds, saveBuilds } from '../savedBuilds';
import { hashOf } from '../shareLink';
import { SharedLink } from './SharedLink';

const Build = () => <p>Build screen at {useLocation().hash || 'no hash'}</p>;

const open = (hash: string) =>
  render(
    <MemoryRouter initialEntries={[`/share#${hash}`]}>
      <Routes>
        <Route path="/share" element={<SharedLink />} />
        <Route path="/build" element={<Build />} />
      </Routes>
    </MemoryRouter>,
  );

const GRAPHS = [{ id: 'theirs', title: 'Theirs', series: ['health'] as const }];

it('keeps the link’s builds beside the player’s, and its graphs, then opens the build screen', async () => {
  saveBuilds(browserStorage(), labelBuild(DEFAULT_BUILDS, '1', 'Mine'));
  open(await hashOf(labelBuild(DEFAULT_BUILDS, '1', 'Theirs'), GRAPHS));
  expect(screen.getByRole('status')).toBeTruthy();
  expect(await screen.findByText('Build screen at no hash')).toBeTruthy();
  const kept = loadBuilds(browserStorage());
  expect(kept?.builds.map(({ id, label }) => `${id} ${label ?? ''}`)).toEqual([
    '1 Mine',
    '2 Theirs',
  ]);
  expect(kept?.selected).toBe('2');
  expect(loadGraphs(browserStorage())).toEqual(GRAPHS);
});

it('opens the player’s own builds, as they were, from a link it can’t read', async () => {
  saveBuilds(browserStorage(), labelBuild(DEFAULT_BUILDS, '1', 'Mine'));
  open('damaged');
  expect(await screen.findByText('Build screen at no hash')).toBeTruthy();
  expect(loadBuilds(browserStorage())?.builds.map(({ label }) => label)).toEqual(['Mine']);
  expect(loadGraphs(browserStorage())).toEqual(DEFAULT_GRAPHS);
});
