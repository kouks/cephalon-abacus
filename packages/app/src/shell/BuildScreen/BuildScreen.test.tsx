import { type Scenario, scenarioSchema } from '@abacus/data/schema/scenario';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';

import type { Engine } from '@/engine/connectEngine';
import type { FightReply } from '@/engine/protocol';
import { engineNow, makeEngineNow } from '@/testing/engine';
import { felarxRiven, userModules } from '@/testing/userRiven';

import type { TopBarProps } from '../TopBar/TopBar';
import { BuildScreen } from './BuildScreen';

/** How often the screen renders: it renders its top bar each time. */
const topBar = vi.hoisted(() => ({ renders: 0 }));
vi.mock('../TopBar/TopBar', async (importOriginal) => {
  const { TopBar } = await importOriginal<{ TopBar: (props: TopBarProps) => ReactNode }>();
  return {
    TopBar: (props: TopBarProps) => {
      topBar.renders += 1;
      return <TopBar {...props} />;
    },
  };
});

// The engine runs on the main thread here, several times a test: with coverage, CI takes over 5 s.
vi.setConfig({ testTimeout: 20_000 });

type Options = {
  readonly fightWait?: number;
  readonly keptFight?: Engine['keptFight'];
  /** What a fight answers: nothing, unless it says. */
  readonly fought?: FightReply;
  /** Which scenarios' evaluations never come: none, unless it says. */
  readonly lost?: (scenario: Scenario) => boolean;
};

/**
 * The main-thread engine, with what it was sent. Its fights say every run is done and go
 * unanswered: 200 runs take too long on the main thread, and the e2e tests fight in the Worker.
 */
const renderScreen = (options: Options = {}) => {
  const { fightWait = 0, keptFight = () => undefined, fought, lost = () => false } = options;
  const engine: Engine = {
    ...engineNow,
    keptFight,
    evaluate: vi.fn<Engine['evaluate']>((scenario) =>
      lost(scenario as Scenario) ? new Promise(() => undefined) : engineNow.evaluate(scenario),
    ),
    simulate: vi.fn<Engine['simulate']>((_scenario, onProgress) => {
      onProgress?.(200, 200);
      return Promise.resolve(fought);
    }),
  };
  render(<BuildScreen engine={engine} fightWait={fightWait} />);
  const sent = (method: 'evaluate' | 'simulate') =>
    vi.mocked(engine[method]).mock.calls.map(([scenario]) => scenario as Scenario);
  return { sent };
};

it('shows the default build’s results against the default target, and how far the runs got', async () => {
  renderScreen();
  expect(await screen.findByRole('heading', { level: 1, name: 'Cephalon Abacus' })).toBeTruthy();
  expect(await screen.findByText('DoT DPS')).toBeTruthy();
  expect(screen.getByText('Clem · level 9,999')).toBeTruthy();
  expect(screen.getByRole('checkbox', { name: 'Steel Path', checked: true })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'A · Felarx' })).toBeTruthy();
  expect(screen.getByText('Update 45 · 45.0.3')).toBeTruthy();
  const progress = await screen.findByRole('progressbar', { name: 'Monte Carlo runs' });
  expect(progress.getAttribute('aria-valuenow')).toBe('200');
});

it('turns Steel Path off from the target line, and evaluates the target without it', async () => {
  const { sent } = renderScreen();
  await userEvent.click(await screen.findByRole('checkbox', { name: 'Steel Path', checked: true }));
  expect(sent('evaluate').at(-1)?.enemy).toMatchObject({ id: 'clem-armorless', steelPath: false });
  expect(screen.getByRole('checkbox', { name: 'Steel Path', checked: false })).toBeTruthy();
});

it('fights again once changes stop, and at once when Run again is pressed', async () => {
  // Timers that also run in real time, so React and user-event go on, but the wait can be skipped.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
  try {
    const { sent } = renderScreen({ fightWait: 60_000 });
    const seed = await screen.findByRole('textbox', { name: 'Seed' });
    await waitFor(() => expect(sent('simulate')).toHaveLength(1));
    await userEvent.clear(seed);
    await userEvent.type(seed, '7{Enter}');
    expect(sent('evaluate').at(-1)?.seed).toBe(7);
    expect(sent('simulate')).toHaveLength(1);
    vi.advanceTimersByTime(60_000);
    expect(sent('simulate')).toHaveLength(2);
    expect(sent('simulate').at(-1)?.seed).toBe(7);
    await userEvent.click(screen.getByRole('button', { name: 'Run again' }));
    expect(sent('simulate')).toHaveLength(3);
  } finally {
    vi.useRealTimers();
  }
});

it('fights a scenario the engine kept at once, without the wait', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
  try {
    const kept = (scenario: unknown) =>
      scenarioSchema.parse(scenario).seed === 1
        ? ({ status: 'failed', message: 'Kept' } as const)
        : undefined;
    const { sent } = renderScreen({ fightWait: 60_000, keptFight: kept });
    const seed = await screen.findByRole('textbox', { name: 'Seed' });
    await waitFor(() => expect(sent('simulate')).toHaveLength(1));
    await userEvent.clear(seed);
    await userEvent.type(seed, '7{Enter}');
    expect(sent('simulate')).toHaveLength(1);
    await userEvent.clear(seed);
    await userEvent.type(seed, '1{Enter}');
    await waitFor(() => expect(sent('simulate')).toHaveLength(2));
    expect(sent('simulate').at(-1)?.seed).toBe(1);
  } finally {
    vi.useRealTimers();
  }
});

it('waits for Run in Monte Carlo once the tab’s fight is in, a new tab’s alone (ABA-480)', async () => {
  const fought = { status: 'failed', message: 'Fought' } as const;
  const { sent } = renderScreen({ fought, lost: ({ build }) => build.weaponId === 'braton' });
  await waitFor(() => expect(sent('simulate')).toHaveLength(1));
  const seed = screen.getByRole('textbox', { name: 'Seed' });
  await userEvent.clear(seed);
  await userEvent.type(seed, '7{Enter}');
  await waitFor(() => expect(sent('evaluate').at(-1)?.seed).toBe(7));
  // On each of the band's three numbers.
  expect(await screen.findAllByText('Waits for Run')).toHaveLength(3);
  const toolbar = screen.getByRole('button', { name: 'Run' }).parentElement ?? document.body;
  expect(within(toolbar).getByText('Out of date')).toBeTruthy();
  expect(sent('simulate')).toHaveLength(1);
  await userEvent.click(screen.getByRole('button', { name: 'Run' }));
  expect(sent('simulate').at(-1)?.seed).toBe(7);
  expect(await screen.findByRole('button', { name: 'Run again' })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Build' }));
  await userEvent.type(screen.getByRole('combobox', { name: 'Weapon' }), 'braton');
  await userEvent.click(screen.getByRole('option', { name: 'Braton' }));
  await userEvent.click(screen.getByRole('button', { name: 'Add build' }));
  expect(screen.getByText('Working out the damage')).toBeTruthy();
  await waitFor(() => expect(sent('simulate').at(-1)?.build.weaponId).toBe('braton'));
  await userEvent.click(screen.getByRole('button', { name: 'A · Felarx' }));
  expect(screen.queryByText('Working out the damage')).toBeNull();
  // Expected value fights every change, as it did.
  await userEvent.click(screen.getByRole('radio', { name: 'Expected value' }));
  await waitFor(() => expect(sent('simulate').at(-1)?.mode).toBe('expected'));
});

it('adds a build of the weapon picked, which shares the target and run settings, and a comparison', async () => {
  // A tab's first fight is at once (ABA-480), a change's waits, as in expected value, past Compare.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
  try {
    const { sent } = renderScreen({ fightWait: 60_000 });
    await userEvent.click(await screen.findByRole('radio', { name: 'Expected value' }));
    await userEvent.click(screen.getByRole('button', { name: 'Build' }));
    await userEvent.type(screen.getByRole('combobox', { name: 'Weapon' }), 'braton');
    await userEvent.click(screen.getByRole('option', { name: 'Braton' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add build' }));
    expect(screen.getByRole('button', { name: 'B · Braton', current: 'page' })).toBeTruthy();
    expect(document.title).toBe('Braton – Cephalon Abacus');
    expect(sent('evaluate').at(-1)?.build).toMatchObject({ weaponId: 'braton', modules: [] });
    expect(sent('evaluate').at(-1)?.mode).toBe('expected');
    await waitFor(() => expect(sent('simulate').at(-1)?.build.weaponId).toBe('braton'));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Steel Path', checked: true }));
    await userEvent.click(screen.getByRole('button', { name: 'Compare' }));
    await userEvent.click(screen.getByRole('button', { name: 'Compare' }));
    expect(document.title).toBe('A · Compare · Felarx vs Braton – Cephalon Abacus');
    // A comparison's screen asks nothing of its own, not even the fight it had waiting.
    vi.advanceTimersByTime(60_000);
    expect(sent('simulate').filter(({ build }) => build.weaponId === 'braton')).toHaveLength(1);
    const asked = sent('evaluate').length;
    await userEvent.click(screen.getByRole('radio', { name: 'Monte Carlo' }));
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    const after = sent('evaluate').slice(asked);
    expect(after.map(({ build }) => build.weaponId)).toEqual(['felarx', 'braton']);
  } finally {
    vi.useRealTimers();
  }
});

it('lists what the numbers leave out as sentences: the swaps to the Incarnon form (ABA-420)', async () => {
  renderScreen();
  await screen.findByText('DoT DPS');
  expect(screen.queryByRole('button', { name: /left out$/ })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: /^Combat and effort/ }));
  await userEvent.click(screen.getByRole('switch', { name: 'Swap to Incarnon form' }));
  await userEvent.keyboard('{Escape}');
  await userEvent.click(await screen.findByRole('button', { name: 'Show 1 left out' }));
  const dialog = await screen.findByRole('dialog', { name: 'Left out of the numbers' });
  expect(dialog.textContent).toContain('numbers leave out the swaps to the Incarnon form');
});

it('equips mods by hand into the build its JSON would be, number for number', async () => {
  const { sent } = renderScreen();
  await screen.findByText('DoT DPS');
  await userEvent.click(screen.getByRole('button', { name: 'Show mods' }));
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search mods' }), 'point blank');
  await userEvent.click(screen.getByRole('row', { name: /^Point Blank/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Add arcane, Arcane, empty' }));
  const arcanes = screen.getByRole('dialog', { name: 'Arcanes for Felarx' });
  await userEvent.click(within(arcanes).getByRole('row', { name: /^Primary Merciless/ }));
  const json: unknown = JSON.parse(`{
    "build": {
      "weaponId": "felarx",
      "modules": [{ "moduleId": "point-blank", "rank": 5 }, { "moduleId": "primary-merciless", "rank": 5 }],
      "conditionals": { "all": "on", "overrides": [] }, "elementOrder": []
    },
    "enemy": { "id": "clem-armorless", "level": 9999, "steelPath": true, "modifiers": [] },
    "aim": { "head": 0, "body": 1, "missBy": 0 },
    "distance": 10, "duration": 20, "mode": "montecarlo"
  }`);
  const scenario = scenarioSchema.parse(json);
  expect(sent('evaluate').at(-1)).toEqual(scenario);
  const slot = await screen.findByRole('button', { name: 'Slot 1: Point Blank, rank 5' });
  await waitFor(() => {
    // The slot's button lies over its card, which shows the gain.
    expect(slot.parentElement?.textContent).toMatch(/Burst DPS\+\d/);
  });
});

it('changes the weapon from its tab, dropping the mods that don’t fit it', async () => {
  const { sent } = renderScreen();
  await screen.findByText('DoT DPS');
  await userEvent.click(screen.getByRole('button', { name: 'Show mods' }));
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search mods' }), 'point blank');
  await userEvent.click(screen.getByRole('row', { name: /^Point Blank/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Actions for A · Felarx' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Change weapon' }));
  await userEvent.type(screen.getByRole('combobox', { name: 'Weapon' }), 'braton');
  await userEvent.click(screen.getByRole('option', { name: 'Braton' }));
  await userEvent.click(screen.getByRole('button', { name: 'Change weapon' }));
  expect(sent('evaluate').at(-1)?.build).toMatchObject({ weaponId: 'braton', modules: [] });
  expect(screen.getByRole('button', { name: 'A · Braton' })).toBeTruthy();
});

it('polarizes a slot, halving its mod’s drain, and counts the Forma', async () => {
  renderScreen();
  await screen.findByText('DoT DPS');
  await userEvent.click(screen.getByRole('button', { name: 'Add mod, Slot 2, empty' }));
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search mods' }), 'point blank');
  await userEvent.click(screen.getByRole('row', { name: /^Point Blank/ }));
  const slot = screen.getByRole('button', { name: 'Slot 2: Point Blank, rank 5' });
  expect(slot.parentElement?.textContent).toContain('Drain 9');
  await userEvent.click(screen.getByRole('button', { name: 'Polarize Slot 2, now none' }));
  await userEvent.click(screen.getByRole('radio', { name: 'Madurai' }));
  expect(slot.parentElement?.textContent).toContain('Drain 5');
  expect(screen.getByText('1 Forma')).toBeTruthy();
});

it('keeps the last results, marked out of date, while the engine works on a change', async () => {
  renderScreen({ lost: ({ build }) => build.modules.length > 0 });
  const dot = await screen.findByText('DoT DPS');
  await userEvent.click(screen.getByRole('button', { name: 'Show mods' }));
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search mods' }), 'point blank');
  await userEvent.click(screen.getByRole('row', { name: /^Point Blank/ }));
  expect(dot.isConnected).toBe(true);
  expect(screen.queryByText('Working out the damage')).toBeNull();
  expect(dot.closest('[aria-busy="true"]')).not.toBeNull();
  // Each firing mode has its own (ABA-399).
  expect(screen.getAllByText('Critical chance')[0]?.closest('[aria-busy="true"]')).not.toBeNull();
});

it('takes the library the user’s items make, while it runs (ABA-351)', async () => {
  const engine: Engine = { ...makeEngineNow(), simulate: () => new Promise(() => undefined) };
  render(<BuildScreen engine={engine} fightWait={0} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Show mods' }));
  const search = screen.getByRole('searchbox', { name: 'Search mods' });
  await userEvent.type(search, 'felarx critatis');
  expect(screen.queryByRole('row', { name: /Felarx Critatis/ })).toBeNull();
  await act(() => engine.userFiles([userModules(felarxRiven)]));
  expect(await screen.findByRole('row', { name: /Felarx Critatis/ })).toBeTruthy();
});

it('renders the run controls alone as runs come in, not the whole screen (ABA-333)', async () => {
  let report: ((done: number, total: number) => void) | undefined;
  const engine: Engine = {
    ...engineNow,
    keptFight: () => undefined,
    simulate: (_scenario, onProgress) => {
      report = onProgress;
      return new Promise(() => undefined);
    },
  };
  render(<BuildScreen engine={engine} fightWait={0} />);
  await screen.findByText('DoT DPS');
  await waitFor(() => expect(report).toBeDefined());
  await act(() => new Promise((settle) => setTimeout(settle, 50)));
  const before = topBar.renders;
  act(() => {
    report?.(50, 200);
    report?.(120, 200);
  });
  const bar = screen.getByRole('progressbar', { name: 'Monte Carlo runs' });
  expect(bar.getAttribute('aria-valuenow')).toBe('120');
  expect(topBar.renders).toBe(before);
});
