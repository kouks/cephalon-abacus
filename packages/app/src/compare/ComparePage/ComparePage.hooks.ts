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
import { sharedWritesOf } from '@/shell/sharedWrites';

import {
  type ById,
  type Entry,
  fightsDue,
  isSameList,
  medianAsks,
  comparedScenarioOf,
  withAnswers,
} from '../comparedAnswers';
import { compareActionsOf, comparedViewOf } from '../comparedView';
import type { ComparePageProps } from './ComparePage';

/** The compared builds and their scenarios: the same list while they are, as the engine asks go by it. */
const useEntries = (state: Builds, library: Library) => {
  const now = comparedOf(shownComparing(state)).map(({ build }) => ({
    id: build.id,
    scenario: comparedScenarioOf(state.shared, build.build, library),
  }));
  const [entries, setEntries] = useState(now);
  if (isSameList(entries, now)) return entries;
  setEntries(now);
  return now;
};

/** Each answer of a list, kept by the build it is for, asked again as the list changes. */
const useAsked = <T extends Reply | GainsReply | FightReply>(
  ask: (scenarios: readonly Scenario[]) => Promise<readonly T[] | undefined>,
  asks: readonly Entry[],
) => {
  const [answers, setAnswers] = useState<ById<T>>(new Map());
  useEffect(() => {
    if (asks.length === 0) return;
    void ask(asks.map(({ scenario }) => scenario)).then((replies) => {
      if (replies !== undefined) setAnswers((kept) => withAnswers(kept, asks, replies));
    });
  }, [ask, asks]);
  return answers;
};

type Fighting = { readonly comparing: Comparing; readonly engine: Engine; readonly wait: number };

/**
 * The fights in, kept with the engine they came from: the page is gone while a build tab is shown,
 * and one changed there is out of date on coming back, not a first fight (ABA-561).
 */
const foughtBefore = new WeakMap<Engine, ById<FightReply>>();

/**
 * The compared builds' fights, as the build screen's are: after `wait` as a scenario changes, at
 * once the first time and where the engine kept them; in Monte Carlo on Run alone, which fights
 * every one. Their progress counts the runs of all of them, on the first one's scenario.
 */
const useFights = (entries: readonly Entry[], { comparing, engine, wait }: Fighting) => {
  const [fought, setFought] = useState<ById<FightReply>>(
    () => foughtBefore.get(engine) ?? new Map(),
  );
  useEffect(() => void foughtBefore.set(engine, fought), [engine, fought]);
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
  }, [comparing, entries, plan, asked.count, wait, progress]);
  const handleRerun = () => {
    setAsked({ scenarios: entries.map(({ scenario }) => scenario), count: asked.count + 1 });
  };
  return { fought, progress, isOutOfDate: plan.isOutOfDate, handleRerun };
};

/** The first build's weapon: the target and run show its scenario, so its aim is the one they write. */
const firstWeapon = (entries: readonly Entry[], library: Library) =>
  library.weapons.get(entries[0]?.scenario.build.weaponId ?? '');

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
  const evaluated = useAsked<Reply>(comparing.evaluate, entries);
  const gained = useAsked<GainsReply>(comparing.gains, entries);
  const fights = useFights(entries, { comparing, engine, wait: fightWait ?? FIGHT_WAIT });
  const asks = useMemo(() => medianAsks(entries, fights.fought), [entries, fights.fought]);
  const runs = useAsked<FightReply>(comparing.sampleRun, asks);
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
