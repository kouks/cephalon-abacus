import { useEffect, useMemo, useState } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import type { Engine } from '@/engine/connectEngine';

import inGameTests from '../inGameTests.json';
import { SHOWCASE, showcaseShotOf, versionOf } from '../showcase';
import type { LandingPageProps } from './LandingPage';

/** The library, the showcase's runs, and their median run fought again in full, for its shot. */
const useShowcase = (engine: Engine) => {
  const [library, setLibrary] = useState<Library>();
  const [runs, setRuns] = useState<SimulationResult>();
  const [median, setMedian] = useState<SimulationResult>();
  useEffect(() => {
    void engine.library().then(setLibrary);
    void engine.simulate(SHOWCASE).then(async (reply) => {
      if (reply?.status !== 'simulated') return;
      setRuns(reply.result);
      const again = await engine.sampleRun({
        ...SHOWCASE,
        run: reply.result.spread?.picks.median ?? 0,
      });
      if (again?.status === 'simulated') setMedian(again.result);
    });
  }, [engine]);
  const shot = useMemo(
    () =>
      median === undefined || library === undefined ? undefined : showcaseShotOf(median, library),
    [median, library],
  );
  return { library, runs, shot };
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

/** The page's fight and words, and the dialog that picks the first build's weapon. */
export const useLandingPage = ({ engine, onStart }: LandingPageProps) => {
  const { library, runs, shot } = useShowcase(engine);
  const [isPicking, setPicking] = useState(false);
  const version = library === undefined ? undefined : versionOf(library);
  return {
    library,
    runs,
    shot,
    version,
    points: pointsOf(version ?? ''),
    tests: inGameTests,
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
