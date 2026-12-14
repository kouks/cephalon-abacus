import { useEffect, useMemo, useRef, useState } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import { withPlayerDefaults } from '@/conditions/playerDefaults';
import type { Engine } from '@/engine/connectEngine';
import type { FightReply, GainsReply, Reply } from '@/engine/protocol';
import { fightProgress } from '@/results/fightProgress';

import { shownName, tabsOf } from '../buildActions';
import { COMPARE } from '../buildTabs';
import { type Build, shownBuild, withCombat, withShown } from '../builds';
import { checkedIn } from '../checkedBuilds';
import { noticesOf, type Shown } from '../notices';
import { keepBuilds, startingBuilds } from '../savedBuilds';
import { shareBuilds } from '../sharing';
import { type Answer, answersTo, fightPlanOf, withRun, withTarget } from '../answers';
import type { BuildScreenProps } from './BuildScreen';

const useLibrary = (engine: Engine) => {
  const [library, setLibrary] = useState<Library>();
  useEffect(() => {
    void engine.library().then(setLibrary);
    // The user's items change it (ABA-351).
    return engine.onLibrary(setLibrary);
  }, [engine]);
  return library;
};

/** Evaluates the scenario, and without each module in turn, each time it changes. */
const useEvaluate = (engine: Engine, scenario: Scenario) => {
  const [evaluated, setEvaluated] = useState<Answer<Reply>>();
  const [gained, setGained] = useState<Answer<GainsReply>>();
  useEffect(() => {
    void engine.evaluate(scenario).then((reply) => {
      if (reply !== undefined) setEvaluated({ scenario, reply });
    });
    void engine.gains(scenario).then((reply) => {
      if (reply !== undefined) setGained({ scenario, reply });
    });
  }, [engine, scenario]);
  return { evaluated, gained };
};

/**
 * Runs the scenario's fight once it has stopped changing for `wait` ms, or at once for the first
 * run, Run and a fight the engine kept (ABA-299), after its evaluation, as the Worker takes them in
 * turn. In Monte Carlo, once a Monte Carlo fight is in, a change waits for Run instead, its results
 * out of date until then (ABA-300). An older fight's answer and progress are ignored. Progress
 * goes to a store the run controls alone read, not to the screen's state (ABA-333). */
const useFight = (engine: Engine, scenario: Scenario, wait: number) => {
  const [fought, setFought] = useState<Answer<FightReply>>();
  const [progress] = useState(fightProgress);
  const [asked, setAsked] = useState<{ readonly scenario: Scenario; readonly count: number }>();
  const count = asked?.count ?? 0;
  const isKept = engine.keptFight(scenario) !== undefined;
  const { isComing, isAnswered, isOutOfDate } = fightPlanOf(scenario, { fought, asked, isKept });
  // Run's count at the last fight started; set as it starts, as a cancelled wait doesn't count.
  const started = useRef(-1);
  useEffect(() => {
    if (!isComing || (isAnswered && started.current === count)) return undefined;
    let isCurrent = true;
    const onProgress = (done: number) => {
      if (isCurrent) progress.set({ scenario, done });
    };
    const timer = setTimeout(
      () => {
        started.current = count;
        void engine.simulate(scenario, onProgress).then((reply) => {
          if (isCurrent && reply !== undefined) setFought({ scenario, reply });
        });
      },
      started.current === count && !isKept ? wait : 0,
    );
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [engine, scenario, count, wait, isComing, isKept, isAnswered, progress]);
  return {
    fought,
    progress,
    isOutOfDate,
    handleRerun: () => setAsked({ scenario, count: count + 1 }),
  };
};

/** How long a change waits before its fight runs: a rank stepped five times runs one fight. */
const FIGHT_WAIT = 2000;

/** What the engine makes of the scenario: none of its answers to an older one. */
const useRun = (engine: Engine, scenario: Scenario, wait: number | undefined) => {
  const answers = useEvaluate(engine, scenario);
  const fight = useFight(engine, scenario, wait ?? FIGHT_WAIT);
  return {
    ...answersTo(scenario, { ...answers, fought: fight.fought }),
    progress: fight.progress,
    handleRerun: fight.handleRerun,
    isFightOutOfDate: fight.isOutOfDate,
  };
};

/** Which of the build's notices the dialog shows, if it is open. */
const useNotices = (run: ReturnType<typeof useRun>, library: Library | undefined) => {
  const [shown, setShown] = useState<Shown>();
  return noticesOf({ shown, setShown, reply: run.reply, fight: run.fight, library });
};

/** The builds, their shared target and run settings, and what the engine makes of the one shown. */
export const useBuildScreen = ({ engine, fightWait, weapon }: BuildScreenProps) => {
  const [kept, setState] = useState(() => startingBuilds(weapon));
  const library = useLibrary(engine);
  const { state, dropped } = useMemo(() => checkedIn(kept, library), [kept, library]);
  useEffect(() => keepBuilds(state, dropped), [state, dropped]);
  const shown = shownBuild(state);
  const { build } = shown;
  // A stable identity: the run starts again only when the scenario does change.
  const scenario = useMemo(() => ({ ...state.shared, build }), [state.shared, build]);
  const run = useRun(engine, scenario, fightWait);
  return {
    library,
    scenario,
    run,
    notices: useNotices(run, library),
    isComparing: state.selected === COMPARE,
    gameVersion: library?.weapons.get(build.weaponId)?.gameVersion ?? '',
    tabs: tabsOf(state, setState, library),
    handleChange: (next: Scenario) => {
      setState({ ...state, shared: withRun(state.shared, next) });
    },
    shown,
    buildName: shownName(state),
    // An older answer's firing modes stand in only while it was for the same weapon.
    attacks:
      run.reply?.status === 'evaluated' && run.answered?.build.weaponId === build.weaponId
        ? run.reply.result.byAttack
        : undefined,
    handleBuild: (next: Build) => {
      setState(withShown(state, { ...next, build: withPlayerDefaults(next.build, library) }));
    },
    handleCombat: (next: Scenario) => {
      setState(withCombat(state, next));
    },
    handleTarget: (next: Scenario) => {
      setState({ ...state, shared: withTarget(state.shared, next) });
    },
    handleShare: () => void shareBuilds(state),
  };
};
