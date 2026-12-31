import { useEffect, useMemo, useRef, useState } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import { comparingOn, type Comparing } from '@/engine/comparing';
import type { Engine } from '@/engine/connectEngine';
import type { FightReply, GainsReply, Reply } from '@/engine/protocol';
import { fightProgress } from '@/results/fightProgress';
import { FIGHT_WAIT } from '@/shell/answers';
import type { Builds } from '@/shell/builds';
import { baselineOf, comparedOf } from '@/shell/compared';
import { shownComparing, shownComparisonName } from '@/shell/comparisons';
import { keptScenarioOf } from '@/shell/keptScenario';
import { sharedWritesOf, shownSettingsOf } from '@/shell/sharedWrites';

import {
  type ById,
  type Entry,
  fightsDue,
  firstWeapon,
  isSameList,
  KEPT,
  type Kept,
  medianAsks,
  unanswered,
  withAnswers,
} from '../comparedAnswers';
import { compareActionsOf, comparedViewOf } from '../comparedView';
import type { ComparePageProps } from './ComparePage';

/** The compared builds and their scenarios: the same list while they are, as the engine asks go by it. */
const useEntries = (state: Builds, library: Library) => {
  const settings = shownSettingsOf(state);
  const now = comparedOf(shownComparing(state)).map(({ build }) => ({
    id: build.id,
    scenario: keptScenarioOf(settings, build, library),
  }));
  const [entries, setEntries] = useState(now);
  if (isSameList(entries, now)) return entries;
  setEntries(now);
  return now;
};

/** Answers in state, and kept with the engine as they change, so they outlive the page (`KEPT`). */
const useKept = <T extends Reply | GainsReply | FightReply>(kept: Kept<T>, engine: Engine) => {
  const [answers, setAnswers] = useState<ById<T>>(() => kept.get(engine) ?? new Map());
  useEffect(() => void kept.set(engine, answers), [kept, engine, answers]);
  return [answers, setAnswers] as const;
};

/** Each answer of a list, by the build it is for, asked for those not answered to their scenario. */
const useAsked = <T extends Reply | GainsReply | FightReply>(
  ask: (scenarios: readonly Scenario[]) => Promise<readonly T[] | undefined>,
  asks: readonly Entry[],
  { engine, kept }: { readonly engine: Engine; readonly kept: Kept<T> },
) => {
  const [answers, setAnswers] = useKept(kept, engine);
  useEffect(() => {
    // The answers in, as `useKept` keeps them before this runs.
    const due = unanswered(asks, kept.get(engine));
    if (due.length === 0) return;
    void ask(due.map(({ scenario }) => scenario)).then((replies) => {
      if (replies !== undefined) setAnswers((before) => withAnswers(before, due, replies));
    });
  }, [ask, asks, kept, engine, setAnswers]);
  return answers;
};

type Fighting = { readonly comparing: Comparing; readonly engine: Engine; readonly wait: number };

/**
 * The compared builds' fights, as the build screen's are: after `wait` as a scenario changes, at
 * once the first time and where the engine kept them; in Monte Carlo on Run alone, which fights
 * every one. Their progress counts the runs of all of them, on the first one's scenario.
 */
const useFights = (entries: readonly Entry[], { comparing, engine, wait }: Fighting) => {
  // Kept, so one changed in its tab is out of date on coming back, not a first fight (ABA-561).
  const [fought, setFought] = useKept(KEPT.fought, engine);
  const [progress] = useState(fightProgress);
  const [asked, setAsked] = useState({ scenarios: [] as readonly Scenario[], count: 0 });
  const plan = useMemo(() => {
    const isKept = (scenario: Scenario) => engine.keptFight(scenario) !== undefined;
    return fightsDue(entries, { fought, asked: asked.scenarios, isKept });
  }, [entries, fought, asked, engine]);
  // Run's count at the last fights started; set as they start, as a cancelled wait doesn't count.
  const started = useRef(-1);
  useEffect(() => {
    const isRun = started.current !== asked.count;
    const list = isRun ? plan.asked : plan.due;
    const first = entries[0]?.scenario;
    if (list.length === 0 || first === undefined) return undefined;
    let isCurrent = true;
    const fight = () => {
      started.current = asked.count;
      const onProgress = (done: number, of: number) => {
        if (isCurrent) progress.set({ scenario: first, done, of });
      };
      const scenarios = list.map(({ scenario }) => scenario);
      void comparing.simulate(scenarios, onProgress).then((replies) => {
        if (isCurrent && replies) setFought((kept) => withAnswers(kept, list, replies));
      });
    };
    const timer = setTimeout(fight, isRun || plan.isKept ? 0 : wait);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [comparing, entries, plan, asked.count, wait, progress, setFought]);
  const handleRerun = () => {
    setAsked({ scenarios: entries.map(({ scenario }) => scenario), count: asked.count + 1 });
  };
  return { fought, progress, isOutOfDate: plan.isOutOfDate, handleRerun };
};

/** The Compare tab: the compared builds, what the engine said of each, and what changes them. */
export const useComparePage = ({
  engine,
  library,
  state,
  onChange,
  fightWait,
}: ComparePageProps) => {
  const comparing = useMemo(() => comparingOn(engine), [engine]);
  const entries = useEntries(state, library);
  const evaluated = useAsked(comparing.evaluate, entries, { engine, kept: KEPT.evaluated });
  const gained = useAsked(comparing.gains, entries, { engine, kept: KEPT.gained });
  const fights = useFights(entries, { comparing, engine, wait: fightWait ?? FIGHT_WAIT });
  const asks = useMemo(() => medianAsks(entries, fights.fought), [entries, fights.fought]);
  const runs = useAsked(comparing.sampleRun, asks, { engine, kept: KEPT.runs });
  const compared = comparedOf(shownComparing(state));
  const view = comparedViewOf({
    ...{ state, library, compared, entries, evaluated, gained, runs },
    fought: fights.fought,
    isFightOutOfDate: fights.isOutOfDate,
  });
  return {
    ...view,
    scenario: entries[0]?.scenario,
    reply: evaluated.get(entries[0]?.id ?? '')?.reply,
    isFightOutOfDate: fights.isOutOfDate,
    progress: fights.progress,
    title: `${shownComparisonName(state)} – Cephalon Abacus`,
    baseline: baselineOf(shownComparing(state))?.build.id ?? '',
    handleRerun: fights.handleRerun,
    ...sharedWritesOf(state, onChange, firstWeapon(entries, library)),
    ...compareActionsOf(state, onChange),
  };
};
