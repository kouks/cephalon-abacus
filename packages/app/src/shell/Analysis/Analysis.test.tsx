import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Engine } from '@/engine/connectEngine';
import { engineNow } from '@/testing/engine';
import { felarxFight } from '@/testing/fight';
import { library } from '@/testing/library';
import { felarxExpected, felarxRuns } from '@/testing/runs';
import { memoryStorage } from '@/testing/storage';

import { Analysis } from './Analysis';

const renderAnalysis = (fight = felarxRuns, scenario: Scenario = { ...felarxFight, runs: 200 }) => {
  const sampleRun = vi.fn<Engine['sampleRun']>(engineNow.sampleRun);
  render(
    <Analysis
      engine={{ ...engineNow, sampleRun }}
      library={library}
      scenario={scenario}
      fight={fight}
      fightScenario={scenario}
      tab="1"
      storage={memoryStorage()}
    />,
  );
  const runs = () => sampleRun.mock.calls.map(([sent]) => (sent as Scenario).run);
  return { runs };
};

it('fights the median run again in full, and the run picked once it is picked', async () => {
  const { runs } = renderAnalysis();
  const { picks } = must(felarxRuns.spread, 'Monte Carlo has a spread');
  const median = `Run ${String(picks.median + 1)}`;
  expect(await screen.findByRole('heading', { name: median })).toBeTruthy();
  expect(await screen.findByRole('heading', { name: 'Damage' })).toBeTruthy();
  expect(runs()).toEqual([picks.median]);
  expect(screen.getByText(/^Median of 200 runs · killed in .* · \d+ reloads?$/)).toBeTruthy();
  const fastest = `Run ${String(picks.fastest + 1)}`;
  await userEvent.click(
    screen.getByRole('radio', { name: new RegExp(`^Fastest kill, ${fastest} · [\\d.]+ s$`) }),
  );
  expect(await screen.findByRole('heading', { name: fastest })).toBeTruthy();
  expect(runs()).toEqual([picks.median, picks.fastest]);
  expect(screen.getByText(/^Fastest kill of 200 runs · killed in/)).toBeTruthy();
  const picker = within(screen.getByRole('radiogroup', { name: 'Run to analyze' }));
  expect(picker.getByRole('radio', { checked: true }).getAttribute('aria-label')).toMatch(
    /^Fastest kill/,
  );
}, 20_000); // two runs fought in full on the main thread, slow under coverage on CI

it('draws the expected-value fight in expected value', async () => {
  const expected = { ...felarxFight, mode: 'expected' } as const;
  const { runs } = renderAnalysis(felarxExpected, expected);
  expect(await screen.findByRole('heading', { name: 'Expected fight over time' })).toBeTruthy();
  expect(await screen.findByRole('heading', { name: 'Damage' })).toBeTruthy();
  expect(runs()).toEqual([0]);
  expect(screen.queryByRole('radiogroup', { name: 'Run to analyze' })).toBeNull();
});

it('draws no other tab’s run while this one’s fight is worked out, and its own again (ABA-480)', async () => {
  const expected = { ...felarxFight, mode: 'expected' } as const;
  const props = { engine: engineNow, library, scenario: expected, storage: memoryStorage() };
  const own = { fight: felarxExpected, fightScenario: expected };
  const { rerender } = render(<Analysis {...props} tab="1" {...own} />);
  expect(await screen.findByRole('heading', { name: 'Damage' })).toBeTruthy();
  rerender(<Analysis {...props} tab="2" />);
  expect(screen.queryByRole('heading', { name: 'Damage' })).toBeNull();
  rerender(<Analysis {...props} tab="1" {...own} />);
  expect(screen.getByRole('heading', { name: 'Damage' })).toBeTruthy();
});
