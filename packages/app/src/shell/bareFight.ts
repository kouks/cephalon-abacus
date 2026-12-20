import type { Scenario } from '@abacus/data/schema/scenario';
import type { SimulationResult } from '@abacus/engine';

import type { FightReply } from '@/engine/protocol';
import { formatMetric, formatStat } from '@/format/numbers';
import { killLabel, killTimeOf } from '@/results/killTime';
import { metricsOf } from '@/results/results';

/** The same weapon, firing mode, target and run, with none of the build's modules on it. */
export const bareOf = (scenario: Scenario): Scenario => ({
  ...scenario,
  build: {
    ...scenario.build,
    modules: [],
    conditionals: { all: 'on', overrides: [] },
    elementOrder: [],
  },
});

/** The time, or why there is none: "None in 20 s" where no run killed. */
const killWords = (fight: SimulationResult) => {
  const metric = killTimeOf(fight);
  if (metric.value !== undefined || metric.note === undefined) return formatMetric(metric);
  return fight.spread?.killed === 0 ? `None in ${formatStat(fight.lasted)} s` : metric.note;
};

const cellsOf = (reply: FightReply | undefined) => {
  if (reply === undefined) return { dps: 'Running', kill: 'Running' };
  if (reply.status !== 'simulated') return { dps: '—', kill: '—' };
  const [dps] = metricsOf({ fight: reply.result });
  return { dps: dps === undefined ? '—' : formatMetric(dps), kill: killWords(reply.result) };
};

/** The build's headline beside the bare weapon's, a row each, as the results band words them. */
export const besideBare = (
  [yours, bare]: readonly FightReply[],
  { group }: Pick<Scenario, 'group'>,
) => {
  const [build, weapon] = [cellsOf(yours), cellsOf(bare)];
  return [
    { label: 'DPS', bare: weapon.dps, yours: build.dps },
    {
      label: killLabel(group !== undefined),
      bare: weapon.kill,
      yours: build.kill,
    },
  ];
};
