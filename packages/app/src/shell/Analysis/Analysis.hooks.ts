import { useEffect, useMemo, useState } from 'react';

import type { Scenario } from '@abacus/data/schema/scenario';
import type { SimulationResult } from '@abacus/engine';

import { attackWordsOf } from '@/format/attackWords';
import type { Engine } from '@/engine/connectEngine';
import { wordsOf } from '@/format/names';
import type { FightReply } from '@/engine/protocol';

import { type ByTab, keepAnswer } from '../answers';
import { sizeOf } from '../groupRuns';
import { pickerOf, pickWordsOf, runName } from '../runPicks';
import type { AnalysisProps } from './Analysis';

/** The run picked, for the fight it is of: a new fight goes back to its median. */
const usePicked = (fight: SimulationResult | undefined) => {
  const [picked, setPicked] = useState<{ fight: SimulationResult; run: number }>();
  const median = fight?.spread?.picks.median;
  const isPicked = picked !== undefined && picked.fight === fight;
  return {
    isPicked,
    run: isPicked ? picked.run : median,
    handlePick: (run: number) => {
      if (fight !== undefined) setPicked({ fight, run });
    },
  };
};

type Sampling = {
  readonly scenario: Scenario | undefined;
  readonly run: number | undefined;
  readonly tab: string;
};

/** The run fought again in full, picked or the one in expected value, kept by tab (ABA-480). */
const useSampleRun = (engine: Engine, { scenario, run, tab }: Sampling) => {
  // A stable identity: the run is fought again only when its scenario or index does change.
  const request = useMemo(
    () => (scenario === undefined ? undefined : { ...scenario, run: run ?? 0 }),
    [scenario, run],
  );
  const [answers, setAnswers] = useState<ByTab<FightReply>>(new Map());
  useEffect(() => {
    if (request === undefined) return;
    void engine.sampleRun(request).then(keepAnswer(setAnswers, { scenario: request, tab }));
  }, [engine, request, tab]);
  const answer = answers.get(tab);
  return {
    fight: answer?.reply.status === 'simulated' ? answer.reply.result : undefined,
    isStale: answer !== undefined && answer.scenario !== request,
  };
};

type Sample = ReturnType<typeof useSampleRun>;

/** What the sample run is called and which run it is, with the cards that pick it, in Monte Carlo. */
const headOf = (
  fight: SimulationResult | undefined,
  run: number | undefined,
  pick: (run: number) => void,
) => {
  if (fight?.spread === undefined || run === undefined)
    return { title: 'Expected fight over time' };
  const { spread } = fight;
  return {
    title: runName(run),
    pick: pickWordsOf(spread, run),
    picker: pickerOf(spread, { run, size: sizeOf(fight), onPick: pick }),
  };
};

/** The run's own sums go beside all runs' once it is fought again for this pick. */
const runFightOf = ({ fight, isStale }: Sample) =>
  fight === undefined || isStale ? {} : { runFight: fight };

/** The run picked among the fight's, and that run fought again in full to draw. */
export const useAnalysis = (props: AnalysisProps) => {
  const { engine, library, scenario, fight, fightScenario, tab } = props;
  const { isPicked, run, handlePick } = usePicked(fight);
  const sample = useSampleRun(engine, { scenario: fightScenario, run, tab });
  const weapon = library.weapons.get(scenario.build.weaponId);
  return {
    isPicked,
    runs: { onPick: handlePick, ...(run === undefined ? {} : { run }), ...runFightOf(sample) },
    sample: {
      weapon: weapon?.name ?? wordsOf(scenario.build.weaponId),
      words: attackWordsOf(weapon),
      ...headOf(fight, run, handlePick),
      isStale: sample.isStale,
      ...(sample.fight === undefined ? {} : { fight: sample.fight }),
    },
  };
};
