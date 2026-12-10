import { createElement } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Status } from '@abacus/data/schema/status';

import { withEnemy } from '@/combat/combat';
import { DamageTypeIcon } from '@/damage/DamageTypeIcon/DamageTypeIcon';
import { numberOrNone } from '@/combat/combatFields';

import { modifierWords } from './modifiers';
import { carries } from './picks';

export type EnemyContext = {
  readonly scenario: Scenario;
  readonly library: Library;
  readonly onChange: (scenario: Scenario) => void;
};

/** shortcut: statuses with no cap (Bleed, Toxin) stop at 99 stacks; raise it if a test needs more. */
const UNCAPPED = 99;
const mostOf = ({ stacking }: Status) => (stacking.kind === 'capped' ? stacking.most : UNCAPPED);

/** The layers that can have just broken, each where the enemy has it. */
const BREAKABLE = [
  { id: 'shield', label: 'Shields just broke', base: 'baseShield' },
  { id: 'overguard', label: 'Overguard just broke', base: 'baseOverguard' },
] as const;

const withStacks = (scenario: Scenario, id: string, stacks: number): Scenario => {
  const others = Object.entries(scenario.enemy.statuses ?? {}).filter(([status]) => status !== id);
  const statuses = Object.fromEntries(stacks > 0 ? [...others, [id, stacks]] : others);
  return withEnemy(scenario, { statuses: Object.keys(statuses).length > 0 ? statuses : undefined });
};

/** A status's mark: the mark of the damage type that procs it, where one does. */
const iconOf = (status: string, library: Library) => {
  const type = [...library.damageTypes.values()].find(({ proc }) => proc === status);
  return type === undefined ? {} : { icon: createElement(DamageTypeIcon, { type: type.id }) };
};

/** Each status on the enemy, a Stepper of its stacks and a button that takes it off, and a Select that adds one. */
export const statusFields = ({ scenario, library, onChange }: EnemyContext) => {
  const on = scenario.enemy.statuses ?? {};
  const statuses = [...library.statuses.values()];
  return {
    steppers: statuses
      .filter(({ id }) => on[id] !== undefined)
      .map((status) => ({
        id: status.id,
        label: status.name,
        value: on[status.id] ?? 1,
        minValue: 1,
        maxValue: mostOf(status),
        onChange: (stacks: number) => onChange(withStacks(scenario, status.id, stacks)),
        remove: {
          label: `Remove ${status.name}`,
          onPress: () => onChange(withStacks(scenario, status.id, 0)),
        },
      })),
    add: {
      label: 'Add a status',
      // The engine gives a status set here no seed, so it never ticks.
      description:
        'It counts for condition mods and does what it does to hits, but deals no damage',
      placeholder: 'Pick a status',
      // Empty again once it has added: a new key would remount it, and strand its closing list.
      value: null,
      options: statuses
        .filter(({ id }) => on[id] === undefined)
        .map(({ id, name }) => ({ id, label: name, ...iconOf(id, library) })),
      onChange: (id: string) => onChange(withStacks(scenario, id, 1)),
    },
  };
};

/** The enemy's level: Steel Path is the target line's (ABA-249). */
export const levelField = ({ scenario, onChange }: EnemyContext) => ({
  label: 'Level',
  value: scenario.enemy.level,
  minValue: 1,
  maxValue: 9999,
  onChange: numberOrNone((level) => {
    if (level !== undefined) onChange(withEnemy(scenario, { level }));
  }),
});

/** A checkbox for each layer the enemy has that can have just broken. */
export const brokenFields = ({ scenario, library, onChange }: EnemyContext) => {
  const broken = scenario.enemy.broken ?? [];
  const enemy = library.enemies.get(scenario.enemy.id);
  const layers = BREAKABLE.filter(({ base }) => (enemy?.[base] ?? 0) > 0);
  return layers.map(({ id, label }) => ({
    id,
    label,
    isSelected: broken.includes(id),
    onChange: (isBroken: boolean) => {
      const next = broken.filter((layer) => layer !== id).concat(isBroken ? [id] : []);
      onChange(withEnemy(scenario, { broken: next.length > 0 ? next : undefined }));
    },
  }));
};

/** The mission modifiers on the enemy, each with what it does and a button that removes it, and a Select of those it can carry. */
export const modifierFields = ({ scenario, library, onChange }: EnemyContext) => {
  const { modifiers } = scenario.enemy;
  const missions = [...library.modules.values()].filter(({ kind }) => kind === 'mission');
  const enemy = library.enemies.get(scenario.enemy.id);
  const added = new Set(modifiers.map(({ moduleId }) => moduleId));
  return {
    rows: missions
      .filter(({ id }) => added.has(id))
      .map((mission) => ({
        id: mission.id,
        label: mission.name,
        description: modifierWords(mission),
        remove: {
          label: `Remove ${mission.name}`,
          onPress: () => {
            const left = modifiers.filter(({ moduleId }) => moduleId !== mission.id);
            onChange(withEnemy(scenario, { modifiers: left }));
          },
        },
      })),
    add: {
      label: 'Add a modifier',
      placeholder: 'Pick a modifier',
      value: null,
      options: missions
        .filter((mission) => !added.has(mission.id) && carries(enemy, mission))
        .map(({ id, name }) => ({ id, label: name })),
      onChange: (id: string) =>
        onChange(withEnemy(scenario, { modifiers: [...modifiers, { moduleId: id }] })),
    },
  };
};
