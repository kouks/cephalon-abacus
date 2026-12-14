import type { Scenario } from '@abacus/data/schema/scenario';
import type { SimulationResult } from '@abacus/engine';

import { columnOf, type SheetBuild } from '@/compare/columns';
import type { FightBuild } from '@/compare/fightRows';
import { evaluateNow, simulateNow } from '@/engine/evaluateNow';
import { gainsOf } from '@/engine/handleRequest';
import { type Build, type Builds, DEFAULT_BUILDS } from '@/shell/builds';
import { type BuildTab, COMPARE, letterOf } from '@/shell/buildTabs';

import { felarxFight } from './fight';
import { library } from './library';

/** A build for the Compare stories: its weapon, its mods in slot order, and its label. */
type Pick = {
  readonly mods: readonly string[];
  readonly label?: string;
  readonly weapon?: { readonly id: string; readonly name: string };
};

/** The Felarx fight over 20 runs, which every compared build fights. */
export const compareFight: Scenario = { ...felarxFight, runs: 20 };

const FELARX = { id: 'felarx', name: 'Felarx' };

const buildOf = ({ mods, label, weapon = FELARX }: Pick, index: number): Build => {
  const modules = mods.map((moduleId) => ({ moduleId }));
  return {
    id: String(index + 1),
    name: weapon.name,
    ...(label !== undefined && { label }),
    build: { ...felarxFight.build, weaponId: weapon.id, modules, incarnonForm: weapon === FELARX },
    slots: Object.fromEntries(modules.map((module, slot) => [String(slot), module])),
  };
};

const fights = new Map<string, SimulationResult>();

/** A scenario's fight, fought once for every fixture that needs it. */
const fightOf = (scenario: Scenario) => {
  const key = JSON.stringify(scenario);
  const fight = fights.get(key) ?? simulateNow(scenario, library);
  fights.set(key, fight);
  return fight;
};

/** A compared build's column, from the engine's real answers, its colour its place. */
export const comparedColumn = (pick: Pick, index: number): SheetBuild => {
  const build = buildOf(pick, index);
  const scenario: Scenario = { ...compareFight, build: build.build };
  const answers = {
    reply: { status: 'evaluated', result: evaluateNow(scenario, library) } as const,
    gains: gainsOf(scenario, library),
    fight: fightOf(scenario),
  };
  return columnOf({ build, index, colour: index }, answers, { scenario, library });
};

/** A compared build the engine failed on. */
export const failedColumn = (pick: Pick, index: number): SheetBuild => {
  const build = buildOf(pick, index);
  const scenario: Scenario = { ...compareFight, build: build.build };
  const reply = { status: 'failed', message: 'No attack of this weapon fires.' } as const;
  return columnOf({ build, index, colour: index }, { reply }, { scenario, library });
};

/** A compared build's fight as the graphs draw it: in Monte Carlo, its median run in full. */
export const comparedFight = (pick: Pick, index: number, mode: Scenario['mode']): FightBuild => {
  const build = buildOf(pick, index);
  const scenario: Scenario = { ...compareFight, mode, build: build.build };
  const fight = fightOf(scenario);
  const median = fight.spread?.picks.median;
  const run = median === undefined ? fight : simulateNow({ ...scenario, run: median }, library);
  const letter = letterOf(index);
  const name = [`${letter} · ${build.name}`, ...(pick.label === undefined ? [] : [pick.label])];
  const spread = fight.spread === undefined ? {} : { spread: fight.spread };
  return { id: build.id, letter, name: name.join(' · '), colour: index, run, ...spread };
};

const GALVANIZED = ['primed-point-blank', 'galvanized-hell', 'galvanized-savvy'];

/** Felarx three ways, one that never kills, another weapon, and one the engine fails on. */
export const SIX_PICKS: readonly Pick[] = [
  { mods: GALVANIZED },
  { mods: [...GALVANIZED, 'primed-ravage'], label: 'Crit' },
  { mods: [...GALVANIZED, 'incendiary-coat'], label: 'Coat' },
  { mods: ['primed-point-blank'], label: 'Budget' },
  { mods: [], weapon: { id: 'mk1-braton', name: 'MK1-Braton' } },
  { mods: GALVANIZED, label: 'Broken' },
];

/** Those six compared, the last one the engine failed on. */
export const sixCompared: readonly SheetBuild[] = SIX_PICKS.map((pick, index) =>
  index === 5 ? failedColumn(pick, index) : comparedColumn(pick, index),
);

/** Every build on the tabs: those six, and two more. */
export const comparedTabs: readonly BuildTab[] = [
  ...sixCompared.map(({ id, weapon, label }) => ({
    id,
    name: weapon,
    ...(label !== undefined && { label }),
  })),
  { id: '7', name: 'Felarx', label: 'Spare' },
  { id: '8', name: 'Kuva Bramma' },
];

/** The screen's state on the Compare tab, comparing these builds at the fixtures' Heavy Gunner. */
export const comparedState = (picks: readonly Pick[], mode: Scenario['mode']): Builds => ({
  builds: picks.map(buildOf),
  selected: COMPARE,
  nextId: picks.length + 1,
  shared: {
    ...DEFAULT_BUILDS.shared,
    enemy: compareFight.enemy,
    aim: compareFight.aim,
    mode,
    runs: 20,
  },
});
