import { afterEach, expect, it, vi } from 'vitest';

import { comparing } from '@/testing/comparing';
import { engineNow } from '@/testing/engine';
import { memoryStorage } from '@/testing/storage';
import * as toasts from '@/ui/toasts';

import { shareBuilds } from './sharing';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const toastOf = async (builds: typeof comparing) => {
  vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn(() => Promise.resolve()) } });
  const shown = vi.spyOn(toasts, 'showToast');
  await shareBuilds(builds, { engine: engineNow, storage: memoryStorage() });
  return shown.mock.calls[0]?.[0];
};

it('says a link made on Compare holds the builds compared (ABA-417)', async () => {
  expect(await toastOf(comparing)).toMatchObject({
    title: 'Link copied',
    description:
      'It holds the 2 compared builds, their rivens, the target and the graphs. Nothing is sent anywhere.',
  });
});

it('says a link made on a build’s tab holds the build on screen', async () => {
  expect((await toastOf({ ...comparing, selected: '2' }))?.description).toMatch(
    /^It holds the build on screen, its rivens, the target/,
  );
});
