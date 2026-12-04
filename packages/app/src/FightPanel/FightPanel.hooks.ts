import { useState } from 'react';

import type { Runs } from '@/debug/fight';
import { fightOutcomeOf, runsLabel } from '@/debug/fight';
import { parseText } from '@/debug/scenarioText';
import type { Engine } from '@/engine/connectEngine';
import type { FightReply } from '@/engine/protocol';

export const useFightPanel = (engine: Engine, text: string) => {
  const [reply, setReply] = useState<FightReply>();
  const [runs, setRuns] = useState<Runs>();
  const [isRunning, setIsRunning] = useState(false);

  const handleRun = () => {
    const parsed = parseText(text);
    if (!parsed.isJson) {
      setReply({ status: 'invalid', problems: [parsed.problem] });
      return;
    }
    setIsRunning(true);
    setRuns(undefined);
    void engine
      .simulate(parsed.value, (done, total) => {
        setRuns({ done, total });
      })
      .then((next) => {
        if (next === undefined) return;
        setReply(next);
        setIsRunning(false);
      });
  };

  return {
    outcome: fightOutcomeOf(reply),
    runs,
    runsText: runs === undefined ? '' : runsLabel(runs),
    status: isRunning ? 'Running the fight' : '',
    handleRun,
  };
};
