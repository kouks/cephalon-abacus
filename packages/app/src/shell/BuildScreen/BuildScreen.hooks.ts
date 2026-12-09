import { useEffect, useMemo, useState } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Engine } from '@/engine/connectEngine';
import type { FightReply, Reply } from '@/engine/protocol';
import { namesIn } from '@/format/names';
import { isLeftOut } from '@/format/warnings';
import { showToast } from '@/ui/toasts';

import { COMPARE } from '../buildTabs';
import type { Builds } from '../builds';
import {
  addBuild,
  copyBuild,
  DEFAULT_BUILDS,
  removeBuild,
  renameBuild,
  shownBuild,
} from '../builds';
import { type Answer, answersTo, withRun } from '../answers';
import type { BuildScreenProps } from './BuildScreen';

const useLibrary = (engine: Engine) => {
  const [library, setLibrary] = useState<Library>();
  useEffect(() => {
    void engine.library().then(setLibrary);
  }, [engine]);
  return library;
};

/**
 * Evaluates the scenario and runs its fight each time it changes or Run again is pressed. The Worker
 * drops a scenario still waiting when a newer one comes, and progress from an older fight is ignored.
 */
const useRun = (engine: Engine, scenario: Scenario) => {
  const [evaluated, setEvaluated] = useState<Answer<Reply>>();
  const [fought, setFought] = useState<Answer<FightReply>>();
  const [progress, setProgress] = useState<Answer<number>>();
  const [rerun, setRerun] = useState(0);
  useEffect(() => {
    let isCurrent = true;
    void engine.evaluate(scenario).then((reply) => {
      if (reply !== undefined) setEvaluated({ scenario, reply });
    });
    const onProgress = (done: number) => {
      if (isCurrent) setProgress({ scenario, reply: done });
    };
    void engine.simulate(scenario, onProgress).then((reply) => {
      if (reply !== undefined) setFought({ scenario, reply });
    });
    return () => {
      isCurrent = false;
    };
  }, [engine, scenario, rerun]);
  return {
    ...answersTo(scenario, { evaluated, fought, progress }),
    handleRerun: () => {
      setRerun(rerun + 1);
    },
  };
};

/** What isn't built yet says so, rather than doing nothing. */
const notYet = (title: string) => () => showToast({ title });

const tabsOf = (state: Builds, setState: (state: Builds) => void) => ({
  builds: state.builds,
  selected: state.selected,
  onSelect: (selected: string) => {
    setState({ ...state, selected });
  },
  onAdd: () => {
    setState(addBuild(state));
  },
  onCopy: (id: string) => {
    setState(copyBuild(state, id));
  },
  onRename: (id: string, name: string) => {
    setState(renameBuild(state, id, name));
  },
  onRemove: (id: string) => {
    setState(removeBuild(state, id));
  },
});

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
export const useBuildScreen = ({ engine }: BuildScreenProps) => {
  const [state, setState] = useState(DEFAULT_BUILDS);
  const { shared } = state;
  const { build } = shownBuild(state);
  // A stable identity: the run starts again only when the scenario does change.
  const scenario = useMemo(() => ({ ...shared, build }), [shared, build]);
  const library = useLibrary(engine);
  const run = useRun(engine, scenario);
  return {
    library,
    scenario,
    run,
    notices: useNotices(run.reply, library),
    isComparing: state.selected === COMPARE,
    gameVersion: library?.weapons.get(build.weaponId)?.gameVersion ?? '',
    tabs: tabsOf(state, setState),
    handleChange: (next: Scenario) => {
      setState({ ...state, shared: withRun(shared, next) });
    },
    handleChangeTarget: notYet('Changing the target comes with the target dialog'),
    handleShare: notYet('Sharing a build isn’t here yet'),
    handleSave: notYet('Saving a build isn’t here yet'),
  };
};
