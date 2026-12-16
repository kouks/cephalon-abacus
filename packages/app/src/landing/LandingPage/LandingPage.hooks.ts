import { useEffect, useMemo, useState } from 'react';

import type { Library } from '@abacus/data/load/library';

import type { Engine } from '@/engine/connectEngine';
import { browserStorage } from '@/sample/stored';
import { tabsOf } from '@/shell/buildActions';
import { type Builds, shownBuild } from '@/shell/builds';
import { addComparison } from '@/shell/comparisons';
import { loadBuilds, saveBuilds } from '@/shell/savedBuilds';
import { rivenManagerOf } from '@/shell/rivenManager';
import { shareBuilds } from '@/shell/sharing';

import inGameTests from '../inGameTests.json';
import { SHOWCASE_RUN, showcaseShotOf, versionOf } from '../showcase';
import type { LandingPageProps } from './LandingPage';

/**
 * The library, and the showcase's runs and shot, worked out ahead of time: a visit fights nothing
 * (ABA-398). The shot waits for the library, which names its parts.
 */
const useShowcase = (engine: Engine) => {
  const [library, setLibrary] = useState<Library>();
  useEffect(() => {
    void engine.library().then(setLibrary);
    // The user's items change it: a riven deleted or imported (ABA-493).
    return engine.onLibrary(setLibrary);
  }, [engine]);
  const shot = useMemo(
    () => (library === undefined ? undefined : showcaseShotOf(SHOWCASE_RUN, library)),
    [library],
  );
  return { library, spread: SHOWCASE_RUN.spread, shot };
};

/** The three points the tests section makes, the library's version in the second. */
const pointsOf = (version: string) => [
  {
    title: 'Every factor is named',
    words:
      'Open any shot or tick to see its base damage, crit, weakness, armor and the rest, with the mod behind each.',
  },
  {
    title: 'One game version at a time',
    words: `The library is on ${version}, and each item records the version it was checked against.`,
  },
  {
    title: 'Open source',
    words:
      'The engine, the data and the tests are public, under MIT. The wiki’s data stays under its own licence.',
  },
];

/**
 * The builds the browser kept, if any: their tabs, each opening the build screen on it, Add, which
 * picks a weapon as the call does, a new comparison, opened, the other actions kept as the build
 * screen keeps them, Share, and the riven manager, a riven deleted there taken off them too.
 */
const useKept = (library: Library | undefined, { engine, onStart, onOpen }: LandingPageProps) => {
  const [kept, setKept] = useState(() => loadBuilds(browserStorage()));
  const [isManaging, setManaging] = useState(false);
  if (kept === undefined) return undefined;
  const keep = (next: Builds) => {
    saveBuilds(browserStorage(), next);
    setKept(next);
  };
  const tabs = tabsOf(kept, keep, library);
  return {
    gameVersion: library?.weapons.get(shownBuild(kept).build.weaponId)?.gameVersion ?? '',
    tabs: {
      ...tabs,
      // None is on screen here: each opens it.
      selected: '',
      onSelect: (selected: string) => {
        saveBuilds(browserStorage(), { ...kept, selected });
        onOpen();
      },
      onCompare: (ids: readonly string[]) => {
        saveBuilds(browserStorage(), addComparison(kept, ids));
        onOpen();
      },
      onAdd: (weaponId: string) => {
        const weapon = library?.weapons.get(weaponId);
        if (weapon !== undefined) onStart(weapon);
      },
    },
    handleShare: () => void shareBuilds(kept),
    rivens: { isOpen: isManaging, onOpenChange: setManaging },
    manager: library && rivenManagerOf(library, engine, { state: kept, setState: keep }),
  };
};

/** The page's fight and words, the builds kept, and the dialog that picks a new build's weapon. */
export const useLandingPage = (props: LandingPageProps) => {
  const { engine, onStart } = props;
  const { library, spread, shot } = useShowcase(engine);
  const kept = useKept(library, props);
  const [isPicking, setPicking] = useState(false);
  const version = library === undefined ? undefined : versionOf(library);
  return {
    library,
    spread,
    shot,
    version,
    points: pointsOf(version ?? ''),
    tests: inGameTests,
    kept,
    call: kept === undefined ? 'Create your first build' : 'Create a build',
    weapons: library === undefined ? [] : [...library.weapons.values()],
    dialog: { isOpen: isPicking, onOpenChange: setPicking },
    handleStart: () => {
      setPicking(true);
    },
    handleWeapon: (weaponId: string) => {
      const weapon = library?.weapons.get(weaponId);
      if (weapon === undefined) return;
      setPicking(false);
      onStart(weapon);
    },
  };
};
