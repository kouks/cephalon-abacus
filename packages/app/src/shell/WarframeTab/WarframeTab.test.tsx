import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { library } from '@/testing/library';

import { withMaxEnergy } from '@/conditions/warframeStats';

import { type Build, DEFAULT_BUILDS, withBuffs } from '../builds';
import { WarframeTab } from './WarframeTab';

const felarx = DEFAULT_BUILDS.builds[0];

const renderTab = (build: Build | undefined = felarx) => {
  const onChange = vi.fn<(build: Build) => void>();
  if (build === undefined) throw new Error('No default build');
  render(
    <WarframeTab library={library} build={build} gains={{ byId: new Map() }} onChange={onChange} />,
  );
  return onChange;
};

const field = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name });

it('puts a Warframe arcane on by keyboard, at its max rank, after the weapon’s modules', async () => {
  const onChange = renderTab();
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement?.textContent).toContain('None');
  await userEvent.keyboard('{Enter}');
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
  const next = onChange.mock.lastCall?.[0];
  expect(next?.warframe).toEqual({ arcane1: { moduleId: 'arcane-arachne', rank: 5 } });
  expect(next?.build.modules).toEqual([{ moduleId: 'arcane-arachne', rank: 5 }]);
});

it('shows its cards, and takes one off by None', async () => {
  const arachne = { moduleId: 'arcane-arachne', rank: 5 };
  if (felarx === undefined) throw new Error('No default build');
  const onChange = renderTab({ ...felarx, warframe: { arcane1: arachne } });
  // The Select's value, its hidden native option, and the card.
  expect(screen.getAllByText('Arcane Arachne')).toHaveLength(3);
  await userEvent.click(screen.getByRole('button', { name: /Arcane 1/ }));
  await userEvent.click(screen.getByRole('option', { name: 'None' }));
  expect(onChange.mock.lastCall?.[0].warframe).toEqual({});
});

it('takes a card off by a right-click, keeping the rest', async () => {
  if (felarx === undefined) throw new Error('No default build');
  const arachne = { moduleId: 'arcane-arachne', rank: 5 };
  const aura = { moduleId: 'corrosive-projection', rank: 5 };
  const onChange = renderTab({ ...felarx, warframe: { aura, arcane1: arachne } });
  const card = screen.getAllByText('Corrosive Projection').at(-1);
  await userEvent.pointer({ keys: '[MouseRight]', ...(card && { target: card }) });
  expect(onChange.mock.lastCall?.[0].warframe).toEqual({ arcane1: arachne });
});

it('has the stats as plain fields, unset ones empty, shields only where a module reads them', () => {
  renderTab();
  expect(
    ['Health', 'Armor', 'Energy', 'Ability strength'].map((name) => field(name).value),
  ).toEqual(['', '', '', '100%']);
  expect(screen.queryByRole('textbox', { name: 'Shields' })).toBeNull();
});

it('shows shields and overshields for Melee Retaliation, which reads them', () => {
  if (felarx === undefined) throw new Error('No default build');
  const modules = [{ moduleId: 'melee-retaliation', rank: 5 }];
  renderTab({ ...felarx, build: { ...felarx.build, modules } });
  expect(field('Shields')).toBeTruthy();
  expect(field('Overshields')).toBeTruthy();
});

it('writes the health, and the energy as the max that the energy follows', async () => {
  const onChange = renderTab();
  await userEvent.type(field('Health'), '370{Enter}');
  expect(onChange.mock.lastCall?.[0].build.player).toEqual({ health: 370 });
  await userEvent.type(field('Energy'), '150{Enter}');
  expect(onChange.mock.lastCall?.[0].build.player).toEqual({ energy: 150, maxEnergy: 150 });
});

it('keeps an energy left set apart from the max, at most the max', () => {
  expect(withMaxEnergy({ energy: 300, maxEnergy: 300 }, 200)).toEqual({
    energy: 200,
    maxEnergy: 200,
  });
  expect(withMaxEnergy({ energy: 120, maxEnergy: 300 }, 400)).toEqual({
    energy: 120,
    maxEnergy: 400,
  });
  expect(withMaxEnergy({ energy: 120, maxEnergy: 300 }, 100)).toEqual({
    energy: 100,
    maxEnergy: 100,
  });
  expect(withMaxEnergy({ energy: 120, maxEnergy: 300 }, undefined)).toEqual({});
});

it('writes ability strength by keyboard', async () => {
  const onChange = renderTab();
  await userEvent.clear(field('Ability strength'));
  await userEvent.type(field('Ability strength'), '245{Enter}');
  expect(onChange.mock.lastCall?.[0].build.abilityStrength).toBe(2.45);
});

it('wears a set’s pieces by its stepper, after the aura and arcanes (ABA-531)', async () => {
  if (felarx === undefined) throw new Error('No default build');
  const arachne = { moduleId: 'arcane-arachne', rank: 5 };
  const onChange = renderTab({ ...felarx, warframe: { arcane1: arachne } });
  await userEvent.click(screen.getByRole('button', { name: /Increase Vigilante Set/ }));
  const next = onChange.mock.lastCall?.[0];
  expect(next?.pieces).toEqual([{ moduleId: 'vigilante-pursuit' }]);
  expect(next?.build.modules).toEqual([arachne, { moduleId: 'vigilante-pursuit' }]);
});

it('puts a shard in a slot, and the same shard in another, as shards repeat', async () => {
  if (felarx === undefined) throw new Error('No default build');
  const violet = { moduleId: 'tauforged-violet-shard-primary-electricity', rank: 0 };
  const onChange = renderTab({ ...felarx, warframe: { shard1: violet } });
  expect(screen.getByText('+45%')).toBeTruthy();
  expect(screen.getByText('Primary Electricity Damage')).toBeTruthy();
  expect(screen.getAllByText('No shard')).toHaveLength(4);
  expect(
    screen.getByRole('button', { name: /^Tauforged Violet: Primary .* Shard 1$/ }),
  ).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: /Shard 2/ }));
  await userEvent.click(
    screen.getByRole('option', { name: 'Tauforged Violet: Primary Electricity Damage, +45%' }),
  );
  expect(onChange.mock.lastCall?.[0].warframe).toEqual({ shard1: violet, shard2: violet });
});

it("opens an empty slot's list on another slot's strength, or on Tauforged", async () => {
  if (felarx === undefined) throw new Error('No default build');
  const crimson = { moduleId: 'crimson-shard-primary-status-chance', rank: 0 };
  renderTab({ ...felarx, warframe: { shard4: crimson } });
  await userEvent.click(screen.getByRole('button', { name: /Shard 1/ }));
  expect(screen.getByRole('radio', { name: 'Normal' }).getAttribute('aria-checked')).toBe('true');
  expect(screen.queryByRole('option', { name: /^Tauforged/ })).toBeNull();
});

it('takes a shard off by None', async () => {
  if (felarx === undefined) throw new Error('No default build');
  const emerald = { moduleId: 'emerald-shard-toxin-status-damage', rank: 0 };
  const onChange = renderTab({ ...felarx, warframe: { shard3: emerald } });
  await userEvent.click(screen.getByRole('button', { name: /Shard 3/ }));
  await userEvent.click(screen.getByRole('option', { name: 'None' }));
  expect(onChange.mock.lastCall?.[0].warframe).toEqual({});
});

it('takes a shard off by a right-click', async () => {
  if (felarx === undefined) throw new Error('No default build');
  const emerald = { moduleId: 'emerald-shard-toxin-status-damage', rank: 0 };
  const onChange = renderTab({ ...felarx, warframe: { shard3: emerald } });
  await userEvent.pointer({
    keys: '[MouseRight]',
    target: screen.getByText('Toxin Status Damage'),
  });
  expect(onChange.mock.lastCall?.[0].warframe).toEqual({});
});

it('has ability range and duration only where a module scales with them (ABA-642)', async () => {
  if (felarx === undefined) throw new Error('No default build');
  renderTab();
  expect(screen.queryByRole('textbox', { name: 'Ability range' })).toBeNull();
  const modules = [...felarx.build.modules, { moduleId: 'contagion-cloud' }];
  const onChange = renderTab({ ...felarx, build: { ...felarx.build, modules } });
  await userEvent.clear(field('Ability duration'));
  await userEvent.type(field('Ability duration'), '145{Enter}');
  expect(onChange.mock.lastCall?.[0].build.abilityDuration).toBe(1.45);
  expect(field('Ability range').value).toBe('100%');
});

it('has ability duration alone for Redline (T-121)', () => {
  if (felarx === undefined) throw new Error('No default build');
  renderTab(withBuffs(felarx, [{ moduleId: 'redline' }]));
  expect(field('Ability duration').value).toBe('100%');
  expect(screen.queryByRole('textbox', { name: 'Ability range' })).toBeNull();
});

it('has ability range alone for Seek (ABA-606)', () => {
  if (felarx === undefined) throw new Error('No default build');
  const modules = [...felarx.build.modules, { moduleId: 'seek' }];
  renderTab({ ...felarx, build: { ...felarx.build, modules } });
  expect(field('Ability range').value).toBe('100%');
  expect(screen.queryByRole('textbox', { name: 'Ability duration' })).toBeNull();
});
