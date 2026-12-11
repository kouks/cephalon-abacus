import { useEffect, useMemo, useState } from 'react';

import type { Scenario } from '@abacus/data/schema/scenario';
import type { SimulationResult } from '@abacus/engine';

import type { Engine } from '@/engine/connectEngine';
import type { FightReply } from '@/engine/protocol';

import type { Answer } from '../answers';
import { pickLabelOf } from '../runsSummary';
import type { AnalysisProps } from './Analysis';

/** The run picked, for the fight it is of: a new fight goes back to its median. */
const usePicked = (fight: SimulationResult | undefined) => {
  const [picked, setPicked] = useState<{ fight: SimulationResult; run: number }>();
  const median = fight?.spread?.picks.median;
  return {
    run: picked !== undefined && picked.fight === fight ? picked.run : median,
    handlePick: (run: number) => {
      if (fight !== undefined) setPicked({ fight, run });
    },
  };
};

/** The run fought again in full: the one picked, or the one fight in expected value. */
const useSampleRun = (engine: Engine, scenario: Scenario | undefined, run: number | undefined) => {
  // A stable identity: the run is fought again only when its scenario or index does change.
  const request = useMemo(
    () => (scenario === undefined ? undefined : { ...scenario, run: run ?? 0 }),
    [scenario, run],
  );
  const [answer, setAnswer] = useState<Answer<FightReply>>();
  useEffect(() => {
    if (request === undefined) return;
    void engine.sampleRun(request).then((reply) => {
      if (reply !== undefined) setAnswer({ scenario: request, reply });
    });
  }, [engine, request]);
  return {
    fight: answer?.reply.status === 'simulated' ? answer.reply.result : undefined,
    isStale: answer !== undefined && answer.scenario !== request,
  };
};

/** The run picked among the fight's, and that run fought again in full to draw. */
export const useAnalysis = ({ engine, fight, fightScenario }: AnalysisProps) => {
  const { run, handlePick } = usePicked(fight);
  const sample = useSampleRun(engine, fightScenario, run);
  const pick = fight === undefined || run === undefined ? undefined : pickLabelOf(fight, run);
  return {
    runs: { onPick: handlePick, ...(run === undefined ? {} : { run }) },
    sample: {
      title: run === undefined ? 'Expected fight over time' : `Run ${String(run + 1)}`,
      isStale: sample.isStale,
      ...(pick === undefined ? {} : { pick }),
      ...(sample.fight === undefined ? {} : { fight: sample.fight }),
    },
  };
};
