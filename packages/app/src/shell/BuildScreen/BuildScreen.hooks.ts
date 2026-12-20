import { useEffect, useMemo, useRef, useState } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Engine } from '@/engine/connectEngine';
import type { FightReply, GainsReply, Reply } from '@/engine/protocol';
import { fightProgress } from '@/results/fightProgress';

import { screenActionsOf, shownName, tabsOf } from '../buildActions';
import { type Build, type Builds, shownBuild } from '../builds';
import { isComparison } from '../comparisons';
import { checkedIn } from '../checkedBuilds';
import { noticesOf, type Shown } from '../notices';
import { keepBuilds, startingBuilds } from '../savedBuilds';
import type { Asking, ByTab } from '../answers';
import { answersTo, attacksOf, FIGHT_WAIT, fightPlanOf, keepAnswer } from '../answers';
import { scenarioOf, settingsOf } from '../sharedWrites';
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
const useEvaluate = (engine: Engine, { scenario, tab }: Asking) => {
  const [evaluated, setEvaluated] = useState<ByTab<Reply>>(new Map());
  const [gained, setGained] = useState<ByTab<GainsReply>>(new Map());
  useEffect(() => {
    void engine.evaluate(scenario).then(keepAnswer(setEvaluated, { scenario, tab }));
    void engine.gains(scenario).then(keepAnswer(setGained, { scenario, tab }));
  }, [engine, scenario, tab]);
  return { evaluated: evaluated.get(tab), gained: gained.get(tab) };
};

/**
 * Runs the scenario's fight once it has stopped changing for `wait` ms; at once for the tab's first
 * (ABA-480), Run and a kept fight (ABA-299). In Monte Carlo, once the tab's fight is Monte Carlo, a
 * change waits for Run, out of date until then (ABA-300). An older fight's answer and progress are
 * ignored; progress goes to a store the run controls alone read (ABA-333). */
type Fighting = { readonly wait: number; readonly isPaused: boolean };

const useFight = (engine: Engine, { scenario, tab }: Asking, { wait, isPaused }: Fighting) => {
  const [fights, setFights] = useState<ByTab<FightReply>>(new Map());
  const fought = fights.get(tab);
  const [progress] = useState(fightProgress);
  const [asked, setAsked] = useState<{ readonly scenario: Scenario; readonly count: number }>();
  const count = asked?.count ?? 0;
  const isKept = engine.keptFight(scenario) !== undefined;
  const { isComing, isAnswered, isOutOfDate } = fightPlanOf(scenario, { fought, asked, isKept });
  // Run's count at the last fight started, and the tabs one started on: a cancelled wait isn't one.
  const started = useRef(-1);
  const begun = useRef(new Set<string>());
  useEffect(() => {
    if (isPaused || !isComing || (isAnswered && started.current === count)) return undefined;
    let isCurrent = true;
    const onProgress = (done: number) => {
      if (isCurrent) progress.set({ scenario, done });
    };
    const timer = setTimeout(
      () => {
        started.current = count;
        begun.current.add(tab);
        void engine.simulate(scenario, onProgress).then((reply) => {
          if (isCurrent) keepAnswer(setFights, { scenario, tab })(reply);
        });
      },
      started.current === count && begun.current.has(tab) && !isKept ? wait : 0,
    );
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [engine, scenario, tab, count, wait, isPaused, isComing, isKept, isAnswered, progress]);
  return {
    fought,
    progress,
    isOutOfDate,
    handleRerun: () => setAsked({ scenario, count: count + 1 }),
  };
};

/** What the engine makes of the scenario: none of its answers to an older one. */
type Running = Omit<Fighting, 'wait'> & { readonly wait: number | undefined };

const useRun = (engine: Engine, asking: Asking, { wait, isPaused }: Running) => {
  const answers = useEvaluate(engine, asking);
  const fight = useFight(engine, asking, { wait: wait ?? FIGHT_WAIT, isPaused });
  return {
    ...answersTo(asking.scenario, { ...answers, fought: fight.fought }),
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
 * The scenario of the build shown, the same object until it changes, and its tab: held on Compare,
 * its fights paused there, as the screen's asks would replace the comparison's (ABA-408).
 */
const useScenario = (state: Builds, { build, target }: Build, library: Library | undefined) => {
  const settings = settingsOf(state.shared, target);
  const scenario = useMemo(() => scenarioOf(settings, build, library), [settings, build, library]);
  const live: Asking = { scenario, tab: state.selected };
  const [held, setHeld] = useState(live);
  if (isComparison(state, state.selected)) return held;
  if (held.scenario !== scenario || held.tab !== state.selected) setHeld(live);
  return live;
};

/** The builds, each with its target, their run settings, and what the engine makes of the one shown. */
export const useBuildScreen = ({ engine, fightWait, weapon }: BuildScreenProps) => {
  const [kept, setState] = useState(() => startingBuilds(weapon));
  const library = useLibrary(engine);
  const { state, dropped } = useMemo(() => checkedIn(kept, library), [kept, library]);
  useEffect(() => keepBuilds(state, dropped), [state, dropped]);
  const shown = shownBuild(state);
  const asking = useScenario(state, shown, library);
  const isComparing = isComparison(state, state.selected);
  const run = useRun(engine, asking, { wait: fightWait, isPaused: isComparing });
  const [isManaging, setManaging] = useState(false);
  return {
    library,
    state,
    setState,
    scenario: asking.scenario,
    run,
    notices: useNotices(run, library),
    isComparing,
    gameVersion: library?.weapons.get(shown.build.weaponId)?.gameVersion ?? '',
    tabs: tabsOf(state, setState, library),
    shown,
    buildName: shownName(state),
    attacks: attacksOf(run, shown.build),
    rivens: { isOpen: isManaging, onOpenChange: setManaging },
    ...screenActionsOf(state, setState, { engine, library }),
  };
};
