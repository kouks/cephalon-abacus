import { Button, Label, ProgressBar } from 'react-aria-components';

import type { Engine } from '@/engine/connectEngine';
import { Headline } from '@/Headline/Headline';

import { useFightPanel } from './FightPanel.hooks';

export type FightPanelProps = { readonly engine: Engine; readonly text: string };

const Problems = ({ problems }: { readonly problems: readonly string[] }) => (
  <ul>
    {problems.map((problem) => (
      <li key={problem}>{problem}</li>
    ))}
  </ul>
);

export const FightPanel = ({ engine, text }: FightPanelProps) => {
  const panel = useFightPanel(engine, text);
  const { outcome, runs } = panel;
  return (
    <section aria-label="Fight over time">
      <h2>Fight over time</h2>
      <Button onPress={panel.handleRun}>Run the fight</Button>
      <p role="status">{panel.status}</p>
      {runs === undefined ? null : (
        <ProgressBar value={runs.done} maxValue={runs.total} valueLabel={panel.runsText}>
          <Label>Monte Carlo runs</Label> <span>{panel.runsText}</span>
        </ProgressBar>
      )}
      {outcome.kind === 'problems' ? <Problems problems={outcome.problems} /> : null}
      {outcome.kind === 'fight' ? <Headline numbers={outcome.numbers} /> : null}
      {outcome.kind === 'fight' ? <Headline numbers={outcome.spread} /> : null}
    </section>
  );
};
