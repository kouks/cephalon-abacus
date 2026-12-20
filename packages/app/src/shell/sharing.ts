import type { Engine } from '@/engine/connectEngine';
import { browserStorage, loadGraphs, saveGraphs } from '@/sample/stored';
import { loadTutorial, saveTutorial } from '@/tutorial/storedTutorial';
import { showToast } from '@/ui/toasts';
import { besideOwn, usedIn } from '@/user/carried';
import { keepUserFiles } from '@/user/keepUserFiles';
import { withRivenIds } from '@/user/rivenIds';
import { loadUserFiles, renamedIn } from '@/user/userFiles';

import type { Builds } from './builds';
import { comparedOf } from './compared';
import { comparingIn, shownComparison } from './comparisons';
import { buildsIn, loadBuilds, saveBuilds } from './savedBuilds';
import { sharedOf } from './linkFormat';
import { API_VERSION, besideKept, hashOf, type Link } from './shareLink';

type Kept = Pick<Storage, 'getItem' | 'setItem'> | undefined;

/** What a link holds, as its toast says: the build on screen, or on a comparison its builds. */
const heldIn = (builds: Builds) => {
  const shown = shownComparison(builds);
  if (shown === undefined) return 'the build on screen, its rivens';
  return `the ${String(comparedOf(comparingIn(builds, shown)).length)} compared builds, their rivens`;
};

type Sharing = { readonly engine: Pick<Engine, 'library'>; readonly storage?: Kept };

/**
 * Copies a link to the build on screen, or on Compare the builds compared (ABA-417), the rivens and
 * other items of the user's they use, the target and the graphs the browser keeps, and says so, or
 * that it couldn't (ABA-403).
 */
export const shareBuilds = async (
  builds: Builds,
  { engine, storage = browserStorage() }: Sharing,
) => {
  const files = usedIn(sharedOf(builds), loadUserFiles(storage));
  const link = { builds, graphs: loadGraphs(storage), files };
  const url = `${location.origin}/share#${hashOf(link, await engine.library())}`;
  try {
    await navigator.clipboard.writeText(url);
    showToast({
      title: 'Link copied',
      description: `It holds ${heldIn(builds)}, the target and the graphs. Nothing is sent anywhere.`,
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

/**
 * A link's items beside the player's, loaded by the engine and kept (ABA-286), and its builds with
 * the ids of those that came in under new ones: an old link's rivens under the ids their stats
 * make (ABA-509), and one of an id the player has for another under a free one.
 */
const carriedBuilds = async (link: Link, engine: Pick<Engine, 'userFiles'>, storage: Kept) => {
  if (link.files.length === 0) return link.builds;
  const carried = withRivenIds(link.files);
  const { files, renamed } = besideOwn(loadUserFiles(storage), carried.files);
  await keepUserFiles(engine, files);
  const text = renamedIn(renamedIn(JSON.stringify(link.builds), carried.renamed), renamed);
  return buildsIn(JSON.parse(text)) ?? link.builds;
};

type Keep = { readonly engine: Pick<Engine, 'userFiles'>; readonly storage?: Kept };

// shortcut: where the browser keeps nothing, a link opens on the default build; carry it in the
// history entry instead if that's ever reported.
/**
 * Keeps a link's builds beside the player's, with the user's items they use, and its graphs, for
 * the build screen to start on.
 */
export const keepLink = async (
  link: Link | undefined,
  { engine, storage = browserStorage() }: Keep,
) => {
  // Whoever comes by a link, even a broken one, came for a build: the tutorial isn't offered.
  saveTutorial(storage, loadTutorial(storage));
  if (link === undefined) {
    showToast({
      title: 'This link can’t be opened',
      description: 'It may have been cut short when it was copied.',
      tone: 'error',
    });
    return;
  }
  const builds = await carriedBuilds(link, engine, storage);
  saveBuilds(storage, besideKept(loadBuilds(storage), builds));
  if (link.graphs !== undefined) saveGraphs(storage, link.graphs);
  if (link.apiVersion >= API_VERSION) return;
  showToast({
    title: 'This link is from an older version of the app',
    description: 'It opened what it could. Its numbers may differ from when it was shared.',
  });
};
