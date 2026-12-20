import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { expect, it } from 'vitest';

import { rivenIdOf } from '@abacus/data/riven/rivenId';

import { DEFAULT_GRAPHS } from '@/sample/layout';
import { browserStorage, loadGraphs } from '@/sample/stored';
import { makeEngineNow } from '@/testing/engine';
import { library } from '@/testing/library';
import { felarxRiven, userModules } from '@/testing/userRiven';
import { TUTORIAL_KEY } from '@/tutorial/storedTutorial';
import { saveUserFiles } from '@/user/userFiles';

import { type Builds, DEFAULT_BUILDS, labelBuild } from '../builds';
import { loadBuilds, saveBuilds } from '../savedBuilds';
import { hashOf } from '../shareLink';
import { SharedLink } from './SharedLink';

const Build = () => <p>Build screen at {useLocation().hash || 'no hash'}</p>;

const open = (hash: string, engine = makeEngineNow()) =>
  render(
    <MemoryRouter initialEntries={[`/share#${hash}`]}>
      <Routes>
        <Route path="/share" element={<SharedLink engine={engine} />} />
        <Route path="/build" element={<Build />} />
      </Routes>
    </MemoryRouter>,
  );

const GRAPHS = [{ id: 'theirs', title: 'Theirs', series: ['health'] as const }];

it('keeps the link’s builds beside the player’s, and its graphs, then opens the build screen', async () => {
  saveBuilds(browserStorage(), labelBuild(DEFAULT_BUILDS, '1', 'Mine'));
  const theirs = labelBuild(DEFAULT_BUILDS, '1', 'Theirs');
  open(hashOf({ builds: theirs, graphs: GRAPHS }, library));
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

it('counts whoever comes by a link, even one it can’t read, as no first visit', async () => {
  open('damaged');
  expect(await screen.findByText('Build screen at no hash')).toBeTruthy();
  expect(loadBuilds(browserStorage())).toBeUndefined();
  // What the build screen's foot offers the tutorial by.
  expect(browserStorage()?.getItem(TUTORIAL_KEY)).not.toBeNull();
});

it('opens the player’s own builds, as they were, from a link it can’t read', async () => {
  saveBuilds(browserStorage(), labelBuild(DEFAULT_BUILDS, '1', 'Mine'));
  open('damaged');
  expect(await screen.findByText('Build screen at no hash')).toBeTruthy();
  expect(loadBuilds(browserStorage())?.builds.map(({ label }) => label)).toEqual(['Mine']);
  expect(loadGraphs(browserStorage())).toEqual(DEFAULT_GRAPHS);
});

/** The builds with a module on the first build's first slot. */
const withModule = ({ builds, ...rest }: Builds, moduleId: string): Builds => ({
  ...rest,
  builds: builds.map((each, index) =>
    index > 0
      ? each
      : {
          ...each,
          build: { ...each.build, modules: [...each.build.modules, { moduleId }] },
          slots: { ...each.slots, 0: { moduleId } },
        },
  ),
});

it('keeps a riven of the player’s id with other stats under the id its stats make, its build on it (ABA-286, ABA-509)', async () => {
  const theirs = { ...felarxRiven, description: ['+90% Critical Chance'] };
  saveUserFiles(browserStorage(), [userModules(felarxRiven)]);
  saveBuilds(browserStorage(), labelBuild(DEFAULT_BUILDS, '1', 'Mine'));
  const engine = makeEngineNow();
  const link = withModule(labelBuild(DEFAULT_BUILDS, '1', 'Theirs'), felarxRiven.id);
  const files = [userModules(theirs)];
  open(hashOf({ builds: link, graphs: GRAPHS, files }, library), engine);
  expect(await screen.findByText('Build screen at no hash')).toBeTruthy();
  const renamed = rivenIdOf(theirs);
  const kept = loadBuilds(browserStorage())?.builds.at(-1)?.build.modules;
  expect(kept?.map(({ moduleId }) => moduleId)).toContain(renamed);
  const modules = (await engine.library()).modules;
  expect(modules.get(renamed)?.description).toEqual(theirs.description);
  expect(modules.get(felarxRiven.id)?.description).toEqual(felarxRiven.description);
});
