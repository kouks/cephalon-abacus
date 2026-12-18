import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { Scenario } from '@abacus/data/schema/scenario';

import type { Engine } from '@/engine/connectEngine';
import type { FightReply } from '@/engine/protocol';
import type { Builds } from '@/shell/builds';
import { comparisonsOf } from '@/shell/comparisons';
import { targetOf } from '@/shell/targets';
import { comparedState, SIX_PICKS } from '@/testing/comparison';
import { engineNow } from '@/testing/engine';
import { felarx } from '@/testing/fight';
import { library } from '@/testing/library';

import { ComparePage } from './ComparePage';

// The engine runs on the main thread here, for every build compared.
vi.setConfig({ testTimeout: 20_000 });

const three = comparedState(SIX_PICKS.slice(0, 3), 'expected');

/**
 * An engine of its own, as the page keeps its answers with it (ABA-580). Gains are fights (ABA-462),
 * seconds of them on this thread on CI's runner, and no test here but the last reads them.
 */
const engineHere = (): Engine => ({ ...engineNow, gains: () => Promise.resolve(undefined) });

const renderPage = (engine: Engine, state: Builds = three) => {
  const onChange = vi.fn<(next: Builds) => void>();
  render(
    <ComparePage
      engine={engine}
      library={library}
      state={state}
      onChange={onChange}
      fightWait={0}
    />,
  );
  return { onChange };
};

describe('ComparePage', () => {
  it('works out and fights every build compared, and titles the page', async () => {
    renderPage(engineHere());
    expect(document.title).toBe('A · Compare – Cephalon Abacus');
    screen.getByRole('button', { name: 'Open C · Felarx · Coat' });
    const health = await screen.findByRole('img', {
      name: /^The enemy’s health over each build’s fight: A /,
    });
    expect(health.getAttribute('aria-label')).toMatch(
      /, B (kills at|leaves it) .*, C kills at [\d.]+ s\.$/,
    );
    screen.getByRole('img', { name: /^Time to kill\. A: .* C: [\d.]+ s\.$/ });
    const dps = within(screen.getByRole('row', { name: /^DPS/ })).getAllByRole('cell');
    expect(dps.map(({ textContent }) => /^[\d,]+/.test(textContent))).toEqual([true, true, true]);
  });

  it('changes the baseline and opens a build, nothing else', async () => {
    const { onChange } = renderPage(engineHere());
    await userEvent.click(screen.getByRole('radio', { name: 'Baseline: B · Felarx · Crit' }));
    expect(onChange.mock.lastCall?.[0].comparisons?.[0]?.compared.baseline).toBe('2');
    await userEvent.click(screen.getByRole('button', { name: 'Open C · Felarx · Coat' }));
    expect(onChange.mock.lastCall?.[0].selected).toBe('3');
  });

  it('fights every build against its own target, which it changes alone (ABA-585)', async () => {
    const evaluate = vi.fn<Engine['evaluate']>((scenario) => engineNow.evaluate(scenario));
    const target = { ...targetOf(three.shared), distance: 30 };
    const own = { ...target, distance: 5 };
    const builds = three.builds.map((build, index) =>
      index === 0 ? { ...build, target: own } : build,
    );
    const comparisons = comparisonsOf(three).map((each) => ({ ...each, target }));
    const { onChange } = renderPage(
      { ...engineHere(), evaluate },
      { ...three, builds, comparisons },
    );
    await waitFor(() => expect(evaluate).toHaveBeenCalledTimes(3));
    const distances = evaluate.mock.calls.map(([scenario]) => (scenario as Scenario).distance);
    expect(distances).toEqual([30, 30, 30]);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Steel Path' }));
    const next = onChange.mock.lastCall?.[0];
    expect(next?.comparisons?.[0]?.target?.enemy.steelPath).toBe(!target.enemy.steelPath);
    expect(next?.builds).toBe(builds);
  });

  it('fights every build again on Run again, counting the runs of all of them', async () => {
    const fought: FightReply = { status: 'simulated', result: felarx.fight };
    const simulate = vi.fn<Engine['simulate']>((_scenario, onProgress) => {
      onProgress?.(20, 20);
      return Promise.resolve(fought);
    });
    const engine = { ...engineHere(), simulate, sampleRun: () => Promise.resolve(fought) };
    renderPage(engine, comparedState(SIX_PICKS.slice(0, 3), 'montecarlo'));
    await waitFor(() => expect(simulate).toHaveBeenCalledTimes(3));
    const progress = await screen.findByRole('progressbar', { name: 'Monte Carlo runs' });
    await waitFor(() => expect(progress.getAttribute('aria-valuenow')).toBe('60'));
    expect(progress.getAttribute('aria-valuemax')).toBe('60');
    await userEvent.click(screen.getByRole('button', { name: 'Run again' }));
    await waitFor(() => expect(simulate).toHaveBeenCalledTimes(6));
  });

  it('keeps its fights while a build tab is shown: one changed there waits for Run (ABA-561)', async () => {
    const fought: FightReply = { status: 'simulated', result: felarx.fight };
    const simulate = vi.fn<Engine['simulate']>(() => Promise.resolve(fought));
    const engine = { ...engineHere(), simulate, sampleRun: () => Promise.resolve(fought) };
    const two = comparedState(SIX_PICKS.slice(0, 2), 'montecarlo');
    const page = render(
      <ComparePage
        engine={engine}
        library={library}
        state={two}
        onChange={vi.fn()}
        fightWait={0}
      />,
    );
    await waitFor(() => expect(simulate).toHaveBeenCalledTimes(2));
    await screen.findByRole('button', { name: 'Run again' });
    page.unmount();
    // B loses a mod in its own tab, while the Compare page isn't there.
    const builds = two.builds.map((build, index) =>
      index === 1 ? { ...build, build: { ...build.build, modules: [] } } : build,
    );
    renderPage(engine, { ...two, builds });
    expect(await screen.findAllByText('Out of date')).not.toHaveLength(0);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(simulate).toHaveBeenCalledTimes(2);
    await userEvent.click(screen.getByRole('button', { name: 'Run' }));
    await waitFor(() => expect(simulate).toHaveBeenCalledTimes(4));
  });

  it('asks again only for a build changed while a build tab was shown (ABA-580)', async () => {
    const gained = (scenario: unknown) =>
      Promise.resolve({
        status: 'gained',
        dps: 200,
        without: (scenario as Scenario).build.modules.map(() => 100),
      } as const);
    const gains = vi.fn<Engine['gains']>(gained);
    const evaluate = vi.fn<Engine['evaluate']>((scenario) => engineNow.evaluate(scenario));
    const engine = { ...engineHere(), gains, evaluate };
    const two = comparedState(SIX_PICKS.slice(0, 2), 'expected');
    const page = render(
      <ComparePage
        engine={engine}
        library={library}
        state={two}
        onChange={vi.fn()}
        fightWait={0}
      />,
    );
    await waitFor(() => expect(gains).toHaveBeenCalledTimes(2));
    await screen.findAllByText('+100%');
    page.unmount();
    // B loses its mods in its own tab, while the Compare page isn't there.
    const builds = two.builds.map((build, index) =>
      index === 1 ? { ...build, slots: {}, build: { ...build.build, modules: [] } } : build,
    );
    renderPage(engine, { ...two, builds });
    // A's gains show at once, from before; B alone is asked again.
    expect(screen.getAllByText('+100%')).not.toHaveLength(0);
    await waitFor(() => expect(gains).toHaveBeenCalledTimes(3));
    expect(gains.mock.lastCall?.[0]).toMatchObject({ build: { modules: [] } });
    expect(evaluate).toHaveBeenCalledTimes(3);
  });
});
