import { browserStorage, loadGraphs, saveGraphs } from '@/sample/stored';
import { showToast } from '@/ui/toasts';

import type { Builds } from './builds';
import { loadBuilds, saveBuilds } from './savedBuilds';
import { API_VERSION, besideKept, hashOf, type Link } from './shareLink';

type Kept = Pick<Storage, 'getItem' | 'setItem'> | undefined;

/** Copies a link to the builds and the graphs the browser keeps, and says so, or that it couldn't. */
export const shareBuilds = async (builds: Builds, storage: Kept = browserStorage()) => {
  const url = `${location.origin}/share#${await hashOf(builds, loadGraphs(storage))}`;
  try {
    await navigator.clipboard.writeText(url);
    showToast({
      title: 'Link copied',
      description: 'It holds your builds, target and graphs. Nothing is sent anywhere.',
      tone: 'success',
    });
  } catch {
    showToast({
      title: 'The browser wouldn’t copy the link',
      description: 'Let the page use the clipboard, and press Share again.',
      tone: 'error',
    });
  }
};

// shortcut: where the browser keeps nothing, a link opens on the default build; carry it in the
// history entry instead if that's ever reported.
/** Keeps a link's builds beside the player's, and its graphs, for the build screen to start on. */
export const keepLink = (link: Link | undefined, storage: Kept = browserStorage()) => {
  if (link === undefined) {
    showToast({
      title: 'This link can’t be opened',
      description: 'It may have been cut short when it was copied.',
      tone: 'error',
    });
    return;
  }
  saveBuilds(storage, besideKept(loadBuilds(storage), link.builds));
  if (link.graphs !== undefined) saveGraphs(storage, link.graphs);
  if (link.apiVersion >= API_VERSION) return;
  showToast({
    title: 'This link is from an older version of the app',
    description: 'It opened what it could. Its numbers may differ from when it was shared.',
  });
};
