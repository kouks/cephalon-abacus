import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Mock } from 'vitest';
import { expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';
import type { Scenario } from '@abacus/data/schema/scenario';

import { evaluateNow } from '@/engine/evaluateNow';
import { library } from '@/testing/library';

import { type Build, DEFAULT_BUILDS, withBuffs, withSlots } from '../builds';
import { ConditionsSection } from './ConditionsSection';

const felarx = withSlots(must(DEFAULT_BUILDS.builds[0], 'A default build'), {
  0: { moduleId: 'galvanized-savvy' },
});

const renderSection = (build: Build = felarx) => {
  const handleChange = vi.fn<(build: Build) => void>();
  const handleScenario = vi.fn<(scenario: Scenario) => void>();
  const scenario = { ...DEFAULT_BUILDS.shared, build: build.build };
  render(
    <ConditionsSection
      library={library}
      build={build}
      buildName="A · Felarx"
      scenario={scenario}
      attacks={evaluateNow(scenario, library).byAttack}
      gains={new Map()}
      onChange={handleChange}
      onScenarioChange={handleScenario}
      onTargetChange={handleScenario}
    />,
  );
  return { handleChange, handleScenario };
};

const last = <T,>(handle: Mock<(value: T) => void>) => must(handle.mock.lastCall, 'A change')[0];

/** Opens the dialog by the band's button that starts with the tab's name. */
const openAt = async (tab: string) => {
  await userEvent.click(screen.getByRole('button', { name: new RegExp(`^${tab}`) }));
  return screen.getByRole('dialog', { name: 'Fight conditions' });
};

it('sums up each tab in the band', () => {
  renderSection(withBuffs(felarx, [{ moduleId: 'roar' }]));
  const band = screen.getByRole('region', { name: 'Fight conditions' });
  expect(within(band).getByRole('button', { name: /^Warframe/ }).textContent).toContain(
    'No aura, arcanes or shards',
  );
  expect(within(band).getByRole('button', { name: /^Combat and effort/ }).textContent).toContain(
    'Not aiming · Body shots at 10 m',
  );
  expect(within(band).getByRole('button', { name: /^Conditionals/ }).textContent).toMatch(
    /\d+ of \d+ on/,
  );
  expect(within(band).getByRole('button', { name: /^Buffs and debuffs/ }).textContent).toContain(
    'Roar',
  );
});

it('has no Combat and effort for a melee weapon, which the Melee dialog sets up (ABA-383)', () => {
  renderSection({ ...felarx, build: { ...felarx.build, weaponId: 'gram-prime' } });
  const band = screen.getByRole('region', { name: 'Fight conditions' });
  expect(within(band).queryByRole('button', { name: /^Combat and effort/ })).toBeNull();
  expect(within(band).getAllByRole('button')).toHaveLength(3);
});

it('lists every item of a tab with its state, on keyboard focus of its line', async () => {
  renderSection(withBuffs(felarx, [{ moduleId: 'roar' }]));
  const lines = async (count: number) => {
    for (let tab = 0; tab < count; tab += 1) await userEvent.tab();
    const tooltip = screen.getByRole('tooltip');
    return within(tooltip)
      .getAllByRole('listitem')
      .map((line) => line.textContent);
  };
  expect(await lines(1)).toEqual(['No aura, arcanes or shards']);
  expect(await lines(2)).toContain('Galvanized Savvy on kill2 of 2');
  expect(await lines(1)).toEqual(['Roar100% strength']);
});

it('opens the dialog at the tab pressed, and gives focus back on Escape', async () => {
  renderSection();
  const dialog = await openAt('Conditionals');
  expect(within(dialog).getByText('A · Felarx')).toBeTruthy();
  const tab = within(dialog).getByRole('tab', { name: 'Conditionals' });
  expect(tab.getAttribute('aria-selected')).toBe('true');
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
  // React Aria gives focus back a frame after the dialog goes.
  await waitFor(() => {
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /^Conditionals/ }));
  });
});

it('writes a combat setting into the scenario', async () => {
  const { handleScenario } = renderSection();
  const dialog = await openAt('Combat and effort');
  await userEvent.click(within(dialog).getByRole('switch', { name: 'Aiming' }));
  expect(last(handleScenario).build.aiming).toBe(true);
  expect(within(dialog).queryByRole('textbox', { name: /^Fight length/ })).toBeNull();
});

it("writes the conditionals the build's mods have into the build", async () => {
  const { handleChange } = renderSection();
  const dialog = await openAt('Conditionals');
  expect(dialog.textContent).toContain('Galvanized Savvy');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Turn all off' }));
  expect(last(handleChange).build.conditionals.all).toBe('off');
});

it('ticks a buff into the fight after the mods, and unticks it', async () => {
  const { handleChange } = renderSection(withBuffs(felarx, [{ moduleId: 'sonar' }]));
  await openAt('Buffs and debuffs');
  await userEvent.click(screen.getByRole('checkbox', { name: /^Roar \+/ }));
  const { buffs, build } = last(handleChange);
  expect(buffs).toEqual([{ moduleId: 'sonar' }, { moduleId: 'roar' }]);
  expect(build.modules.map(({ moduleId }) => moduleId)).toEqual([
    'galvanized-savvy',
    'sonar',
    'roar',
  ]);
  await userEvent.click(screen.getByRole('checkbox', { name: /^Sonar / }));
  expect(last(handleChange).buffs).toEqual([]);
});

it('takes out the other of a choice of one when one is ticked', async () => {
  const { handleChange } = renderSection(withBuffs(felarx, [{ moduleId: 'deaths-harvest' }]));
  await openAt('Buffs and debuffs');
  await userEvent.click(screen.getByRole('checkbox', { name: /^or Reap/ }));
  expect(last(handleChange).buffs).toEqual([{ moduleId: 'reap' }]);
});

it('sets Vicious Bond’s companion hits on its chip, and its conditional row says so', async () => {
  const { handleChange } = renderSection(withBuffs(felarx, [{ moduleId: 'vicious-bond' }]));
  const dialog = await openAt('Buffs and debuffs');
  const chip = within(dialog).getByRole('group', { name: 'Vicious Bond' });
  const hits = within(chip).getByRole<HTMLInputElement>('textbox', { name: 'Companion hits' });
  expect(hits.value).toBe('7');
  await userEvent.click(within(chip).getByRole('button', { name: /Decrease/ }));
  const { overrides } = last(handleChange).build.conditionals;
  expect(overrides).toEqual([
    { sourceId: 'vicious-bond', trigger: 'onCompanionHit', state: { stacks: 6 } },
  ]);
  await userEvent.click(within(dialog).getByRole('tab', { name: 'Conditionals' }));
  expect(dialog.textContent).toContain('Set on its chip, in Buffs and debuffs');
});

it("sets Electric Shield's shields on its chip, 6 to start", async () => {
  const { handleChange } = renderSection(withBuffs(felarx, [{ moduleId: 'electric-shield' }]));
  const dialog = await openAt('Buffs and debuffs');
  const chip = within(dialog).getByRole('group', { name: 'Electric Shield' });
  const shields = within(chip).getByRole<HTMLInputElement>('textbox', { name: 'Shields' });
  expect(shields.value).toBe('6');
  await userEvent.click(within(chip).getByRole('button', { name: /Decrease/ }));
  expect(last(handleChange).build.conditionals.overrides).toEqual([
    { sourceId: 'electric-shield', trigger: 'whileThroughShields', state: { stacks: 5 } },
  ]);
});

it('says what a buff gives the weapon, at its cap: Blood Gambit on Corecracker', async () => {
  const corecracker = { ...felarx, build: { ...felarx.build, weaponId: 'corecracker' } };
  renderSection(withBuffs(corecracker, [{ moduleId: 'blood-gambit', abilityStrength: 3.29 }]));
  const dialog = await openAt('Buffs and debuffs');
  const inFight = within(dialog).getByRole('region', { name: 'In the fight' });
  expect(within(inFight).getByText('+400% multishot')).toBeTruthy();
  expect(within(dialog).getByText('+150% multishot')).toBeTruthy();
});

it("sets a buff's strength and removes it", async () => {
  const { handleChange } = renderSection(withBuffs(felarx, [{ moduleId: 'roar' }]));
  const dialog = await openAt('Buffs and debuffs');
  const inFight = within(dialog).getByRole('region', { name: 'In the fight' });
  await userEvent.type(
    within(inFight).getByRole('textbox', { name: "Caster's strength" }),
    '{Control>}a{/Control}300{Enter}',
  );
  expect(last(handleChange).build.modules.at(-1)).toEqual({ moduleId: 'roar', abilityStrength: 3 });
  await userEvent.click(screen.getByRole('button', { name: 'Remove Roar' }));
  expect(last(handleChange).build.modules).toEqual([{ moduleId: 'galvanized-savvy' }]);
});

it('adds Resupply with Viral, reloading by its cast', async () => {
  const { handleChange } = renderSection();
  await openAt('Buffs and debuffs');
  await userEvent.click(screen.getByRole('checkbox', { name: /^Resupply / }));
  expect(last(handleChange).buffs).toEqual([{ moduleId: 'resupply', element: 'viral' }]);
  expect(last(handleChange).build.reloadByCast).toBe(true);
});

it('reloads again once the switch is off, and drops the flag with Resupply (ABA-389)', async () => {
  const resupply = withBuffs(felarx, [{ moduleId: 'resupply', element: 'viral' }]);
  const { handleChange } = renderSection({
    ...resupply,
    build: { ...resupply.build, reloadByCast: true },
  });
  await openAt('Buffs and debuffs');
  await userEvent.click(screen.getByRole('switch', { name: 'Reload using Resupply' }));
  expect(last(handleChange).build).not.toHaveProperty('reloadByCast');
  expect(last(handleChange).buffs).toEqual([{ moduleId: 'resupply', element: 'viral' }]);
  await userEvent.click(screen.getByRole('button', { name: 'Remove Resupply' }));
  expect(last(handleChange).build).not.toHaveProperty('reloadByCast');
});

it("keeps Resupply's element through a strength", async () => {
  const { handleChange } = renderSection(
    withBuffs(felarx, [{ moduleId: 'resupply', element: 'viral' }]),
  );
  const dialog = await openAt('Buffs and debuffs');
  await userEvent.type(
    within(dialog).getByRole('textbox', { name: "Caster's strength" }),
    '{Control>}a{/Control}300{Enter}',
  );
  expect(last(handleChange).buffs).toEqual([
    { moduleId: 'resupply', element: 'viral', abilityStrength: 3 },
  ]);
});

it("writes the Incarnon form from Combat into the scenario, whose build is the build's", async () => {
  const { handleScenario } = renderSection();
  await openAt('Combat and effort');
  await userEvent.click(screen.getByRole('switch', { name: 'Swap to Incarnon form' }));
  expect(last(handleScenario).build.incarnonForm).toBe(true);
});

it('writes where the shots go into the scenario, which every build shares', async () => {
  const { handleScenario } = renderSection();
  await openAt('Combat and effort');
  const effort = screen.getByRole('region', { name: 'Effort' });
  await userEvent.clear(within(effort).getByRole('textbox', { name: /^Headshots/ }));
  await userEvent.type(within(effort).getByRole('textbox', { name: /^Headshots/ }), '60{Enter}');
  expect(last(handleScenario).aim).toMatchObject({ head: 0.6, body: 0.4 });
});

it('has no Incarnon form for a weapon without one', async () => {
  renderSection({ ...felarx, build: { ...felarx.build, weaponId: 'hek', modules: [] } });
  await openAt('Combat and effort');
  expect(screen.queryByRole('switch', { name: 'Swap to Incarnon form' })).toBeNull();
});

it('opens the target over the dialog where a module counts a status the weapon lacks', async () => {
  const gram = { ...felarx, build: { ...felarx.build, weaponId: 'gram-prime' } };
  renderSection(withSlots(gram, { 0: { moduleId: 'melee-careen' } }));
  const dialog = await openAt('Conditionals');
  expect(dialog.textContent).toContain(
    "Melee Careen counts the target's Cold stacks: it needs 10, which is Frozen. The target has none.",
  );
  await userEvent.click(within(dialog).getByRole('button', { name: "Set the target's statuses" }));
  expect(screen.getByRole('dialog', { name: 'Change target' })).toBeTruthy();
});

/** The first hit's factor of that name, from the engine, for the scenario the build makes. */
const factorOf = (build: Build, name: string) => {
  const scenario = { ...DEFAULT_BUILDS.shared, build: build.build };
  const hit = evaluateNow(scenario, library).byAttack[0]?.shots[0]?.shot.hits[0]?.hit.trace;
  return must(hit, 'A first hit').factors.find((factor) => factor.name === name);
};

const bulwarkOf = (factor: ReturnType<typeof factorOf>) =>
  factor?.effects.find(({ source }) => source.id === 'primary-bulwark')?.value;

it("writes the Warframe's armor, which Primary Bulwark reads, up to +500%", async () => {
  const bulwark = withSlots(felarx, { arcane: { moduleId: 'primary-bulwark' } });
  const { handleChange } = renderSection(bulwark);
  const dialog = await openAt('Warframe');
  expect(within(dialog).queryByText('Primary Bulwark')).toBeNull();
  await userEvent.type(within(dialog).getByRole('textbox', { name: 'Armor' }), '1400{Enter}');
  expect(last(handleChange).build.player).toEqual({ armor: 1400 });
  expect(bulwarkOf(factorOf(last(handleChange), 'base'))).toBe(4);
  const most = { ...bulwark, build: { ...bulwark.build, player: { armor: 2000 } } };
  expect(bulwarkOf(factorOf(most, 'base'))).toBe(5);
  expect(bulwarkOf(factorOf(bulwark, 'base'))).toBeUndefined();
});

it("writes Secondary Surge's energy, which makes one cast's shot 1.75x at 150", async () => {
  const lex = { ...felarx, build: { ...felarx.build, weaponId: 'lex-prime' } };
  const surge = withSlots(lex, { arcane: { moduleId: 'secondary-surge' } });
  const oneCast = {
    all: 'off' as const,
    overrides: [
      { sourceId: 'secondary-surge', trigger: 'onAbilityCast' as const, state: { stacks: 1 } },
    ],
  };
  const { handleChange } = renderSection({
    ...surge,
    build: { ...surge.build, conditionals: oneCast },
  });
  const dialog = await openAt('Conditionals');
  expect(dialog.textContent).toContain('the next shot spends them');
  const left = within(dialog).getByRole('textbox', { name: 'Mean energy left' });
  await userEvent.clear(left);
  await userEvent.type(left, '150{Enter}');
  expect(last(handleChange).build.player).toEqual({ energy: 150 });
  expect(factorOf(last(handleChange), 'final.surge')?.value).toBeCloseTo(1.75, 12);
});
