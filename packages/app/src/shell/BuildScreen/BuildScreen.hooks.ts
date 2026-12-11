import { useEffect, useMemo, useRef, useState } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Engine } from '@/engine/connectEngine';
import type { FightReply, GainsReply, Reply } from '@/engine/protocol';
import { namesIn } from '@/format/names';
import { isLeftOut } from '@/format/warnings';
import { showToast } from '@/ui/toasts';

import { COMPARE } from '../buildTabs';
import { tabsOf } from '../buildActions';
import { type Build, shownBuild, withCombat, withShown } from '../builds';
import { checkedIn } from '../checkedBuilds';
import { keepBuilds, startingBuilds } from '../savedBuilds';
import { type Answer, answersTo, withRun, withTarget } from '../answers';
import type { BuildScreenProps } from './BuildScreen';

const useLibrary = (engine: Engine) => {
  const [library, setLibrary] = useState<Library>();
  useEffect(() => {
    void engine.library().then(setLibrary);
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
 * run and Run again, after its evaluation, as the Worker takes them in turn. Progress from an older
 * fight is ignored.
 */
const useFight = (engine: Engine, scenario: Scenario, wait: number) => {
  const [fought, setFought] = useState<Answer<FightReply>>();
  const [progress, setProgress] = useState<Answer<number>>();
  const [rerun, setRerun] = useState(0);
  // Run again's count at the last fight started; set as it starts, as a cancelled wait doesn't count.
  const started = useRef(-1);
  useEffect(() => {
    let isCurrent = true;
    const onProgress = (done: number) => {
      if (isCurrent) setProgress({ scenario, reply: done });
    };
    const timer = setTimeout(
      () => {
        started.current = rerun;
        void engine.simulate(scenario, onProgress).then((reply) => {
          if (reply !== undefined) setFought({ scenario, reply });
        });
      },
      started.current === rerun ? wait : 0,
    );
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [engine, scenario, rerun, wait]);
  return { fought, progress, handleRerun: () => setRerun(rerun + 1) };
};

/** How long a change waits before its fight runs: a rank stepped five times runs one fight. */
const FIGHT_WAIT = 2000;

/** What the engine makes of the scenario: none of its answers to an older one. */
const useRun = (engine: Engine, scenario: Scenario, wait: number | undefined) => {
  const answers = useEvaluate(engine, scenario);
  const { handleRerun, ...fight } = useFight(engine, scenario, wait ?? FIGHT_WAIT);
  return { ...answersTo(scenario, { ...answers, ...fight }), handleRerun };
};

/** What isn't built yet says so, rather than doing nothing. */
const notYet = (title: string) => () => showToast({ title });

const useNotices = (reply: Reply | undefined, library: Library | undefined) => {
  const [shown, setShown] = useState<'problems' | 'leftOut'>();
  const warnings = reply?.status === 'evaluated' ? reply.result.warnings : [];
  return {
    dialog: {
      isOpen: shown !== undefined,
      title: shown === 'leftOut' ? 'Left out of the numbers' : 'Check the build',
      onOpenChange: () => {
        setShown(undefined);
      },
    },
    warnings: warnings.filter((warning) => isLeftOut(warning) === (shown === 'leftOut')),
    nameOf: library === undefined ? undefined : namesIn(library),
    handleShowWarnings: () => {
      setShown('problems');
    },
    handleShowLeftOut: () => {
      setShown('leftOut');
    },
  };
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
    notices: useNotices(run.reply, library),
    isComparing: state.selected === COMPARE,
    gameVersion: library?.weapons.get(build.weaponId)?.gameVersion ?? '',
    tabs: tabsOf(state, setState, library),
    handleChange: (next: Scenario) => {
      setState({ ...state, shared: withRun(state.shared, next) });
    },
    shown,
    // An older answer's firing modes stand in only while it was for the same weapon.
    attacks:
      run.reply?.status === 'evaluated' && run.answered?.build.weaponId === build.weaponId
        ? run.reply.result.byAttack
        : undefined,
    handleBuild: (next: Build) => {
      setState(withShown(state, next));
    },
    handleCombat: (next: Scenario) => {
      setState(withCombat(state, next));
    },
    handleTarget: (next: Scenario) => {
      setState({ ...state, shared: withTarget(state.shared, next) });
    },
    handleShare: notYet('Sharing a build isn’t here yet'),
  };
};
