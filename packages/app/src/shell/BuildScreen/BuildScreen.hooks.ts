import { useEffect, useMemo, useRef, useState } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Engine } from '@/engine/connectEngine';
import type { FightReply, GainsReply, Reply } from '@/engine/protocol';
import { fightProgress } from '@/results/fightProgress';

import { screenActionsOf, shownName, tabsOf } from '../buildActions';
import { COMPARE } from '../buildTabs';
import { type Build, type Builds, shownBuild } from '../builds';
import { checkedIn } from '../checkedBuilds';
import { noticesOf, type Shown } from '../notices';
import { keepBuilds, startingBuilds } from '../savedBuilds';
import { type Answer, answersTo, attacksOf, FIGHT_WAIT, fightPlanOf } from '../answers';
import { scenarioOf } from '../sharedWrites';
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
 * run, Run and a kept fight (ABA-299), after its evaluation. In Monte Carlo, once a Monte Carlo fight
 * is in, a change waits for Run, out of date until then (ABA-300). An older fight's answer and
 * progress are ignored; progress goes to a store the run controls alone read (ABA-333). */
type Fighting = { readonly wait: number; readonly isPaused: boolean };

const useFight = (engine: Engine, scenario: Scenario, { wait, isPaused }: Fighting) => {
  const [fought, setFought] = useState<Answer<FightReply>>();
  const [progress] = useState(fightProgress);
  const [asked, setAsked] = useState<{ readonly scenario: Scenario; readonly count: number }>();
  const count = asked?.count ?? 0;
  const isKept = engine.keptFight(scenario) !== undefined;
  const { isComing, isAnswered, isOutOfDate } = fightPlanOf(scenario, { fought, asked, isKept });
  // Run's count at the last fight started; set as it starts, as a cancelled wait doesn't count.
  const started = useRef(-1);
  useEffect(() => {
    if (isPaused || !isComing || (isAnswered && started.current === count)) return undefined;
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
  }, [engine, scenario, count, wait, isPaused, isComing, isKept, isAnswered, progress]);
  return {
    fought,
    progress,
    isOutOfDate,
    handleRerun: () => setAsked({ scenario, count: count + 1 }),
  };
};

/** What the engine makes of the scenario: none of its answers to an older one. */
type Running = Omit<Fighting, 'wait'> & { readonly wait: number | undefined };

const useRun = (engine: Engine, scenario: Scenario, { wait, isPaused }: Running) => {
  const answers = useEvaluate(engine, scenario);
  const fight = useFight(engine, scenario, { wait: wait ?? FIGHT_WAIT, isPaused });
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

/**
 * The scenario of the build shown, the same object until it changes: held on Compare, and its
 * fights paused there, as the screen's asks of the engine would replace the comparison's (ABA-408).
 */
const useScenario = (state: Builds, build: Build['build'], library: Library | undefined) => {
  const live = useMemo(
    () => scenarioOf(state.shared, build, library),
    [state.shared, build, library],
  );
  const [held, setHeld] = useState(live);
  if (state.selected !== COMPARE && held !== live) setHeld(live);
  return state.selected === COMPARE ? held : live;
};

/** The builds, their shared target and run settings, and what the engine makes of the one shown. */
export const useBuildScreen = ({ engine, fightWait, weapon }: BuildScreenProps) => {
  const [kept, setState] = useState(() => startingBuilds(weapon));
  const library = useLibrary(engine);
  const { state, dropped } = useMemo(() => checkedIn(kept, library), [kept, library]);
  useEffect(() => keepBuilds(state, dropped), [state, dropped]);
  const shown = shownBuild(state);
  const { build } = shown;
  const scenario = useScenario(state, build, library);
  const isComparing = state.selected === COMPARE;
  const run = useRun(engine, scenario, { wait: fightWait, isPaused: isComparing });
  return {
    library,
    state,
    setState,
    scenario,
    run,
    notices: useNotices(run, library),
    isComparing,
    gameVersion: library?.weapons.get(build.weaponId)?.gameVersion ?? '',
    tabs: tabsOf(state, setState, library),
    shown,
    buildName: shownName(state),
    attacks: attacksOf(run, build),
    ...screenActionsOf(state, setState, library),
  };
};
