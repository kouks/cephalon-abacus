import type { Scenario } from '@abacus/data/schema/scenario';

import { columnOf, type SheetBuild } from '@/compare/columns';
import { evaluateNow, simulateNow } from '@/engine/evaluateNow';
import { gainsOf } from '@/engine/handleRequest';
import type { Build } from '@/shell/builds';
import type { BuildTab } from '@/shell/buildTabs';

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

/** A compared build's column, from the engine's real answers, its colour its place. */
export const comparedColumn = (pick: Pick, index: number): SheetBuild => {
  const build = buildOf(pick, index);
  const scenario: Scenario = { ...compareFight, build: build.build };
  const answers = {
    reply: { status: 'evaluated', result: evaluateNow(scenario, library) } as const,
    gains: gainsOf(scenario, library),
    fight: simulateNow(scenario, library),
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

const GALVANIZED = ['primed-point-blank', 'galvanized-hell', 'galvanized-savvy'];

/** Six compared builds: Felarx three ways, one that never kills, another weapon, and one that fails. */
export const sixCompared: readonly SheetBuild[] = [
  comparedColumn({ mods: GALVANIZED }, 0),
  comparedColumn({ mods: [...GALVANIZED, 'primed-ravage'], label: 'Crit' }, 1),
  comparedColumn({ mods: [...GALVANIZED, 'incendiary-coat'], label: 'Coat' }, 2),
  comparedColumn({ mods: ['primed-point-blank'], label: 'Budget' }, 3),
  comparedColumn({ mods: [], weapon: { id: 'mk1-braton', name: 'MK1-Braton' } }, 4),
  failedColumn({ mods: GALVANIZED, label: 'Broken' }, 5),
];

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
