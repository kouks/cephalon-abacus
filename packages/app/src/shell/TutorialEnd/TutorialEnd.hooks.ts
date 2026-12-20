import { useEffect, useState } from 'react';

import type { FightReply } from '@/engine/protocol';
import { partsOf } from '@/tutorial/tutorial';

import { bareOf, besideBare } from '../bareFight';
import type { TutorialEndProps } from './TutorialEnd';

/**
 * The build's fight, which the engine kept if the screen fought it, then the bare weapon's. They
 * wait for a fight of the screen's that is coming, as the engine answers the newest one alone.
 */
const useFights = ({ engine, screen }: TutorialEndProps) => {
  const { scenario, run } = screen;
  const isComing = !run.isFightOutOfDate && run.fightScenario !== scenario;
  const [fights, setFights] = useState<readonly FightReply[]>([]);
  useEffect(() => {
    if (isComing) return undefined;
    let isCurrent = true;
    const fight = async () => {
      for (const each of [scenario, bareOf(scenario)]) {
        const reply = await engine.simulate(each);
        if (!isCurrent || reply === undefined) return;
        setFights((was) => [...was, reply]);
      }
    };
    void fight();
    return () => {
      isCurrent = false;
      setFights([]);
    };
  }, [engine, scenario, isComing]);
  return fights;
};

/** The two fights in words, and the parts done. */
export const useTutorialEnd = (props: TutorialEndProps) => {
  const { screen, tutorial, onClose } = props;
  const fights = useFights(props);
  return {
    weapon: screen.shown.name,
    rows: besideBare(fights, screen.scenario),
    isRunning: fights.length < 2,
    parts: partsOf(tutorial),
    handleOpenChange: (isOpen: boolean) => {
      if (!isOpen) onClose();
    },
  };
};
