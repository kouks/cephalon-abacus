import { createElement } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Status } from '@abacus/data/schema/status';

import { withEnemy } from '@/combat/combat';
import { DamageTypeIcon } from '@/damage/DamageTypeIcon/DamageTypeIcon';
import { numberOrNone } from '@/combat/combatFields';

export type EnemyContext = {
  readonly scenario: Scenario;
  readonly library: Library;
  readonly onChange: (scenario: Scenario) => void;
};

/** shortcut: statuses with no cap (Bleed, Toxin) stop at 99 stacks; raise it if a test needs more. */
const UNCAPPED = 99;
const mostOf = ({ stacking }: Status) => (stacking.kind === 'capped' ? stacking.most : UNCAPPED);

const BREAKABLE = [
  { id: 'shield', label: 'Shields just broke' },
  { id: 'overguard', label: 'Overguard just broke' },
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

/** Each status on the enemy, a Stepper of its stacks, and a Select that adds one not on it. */
export const statusFields = ({ scenario, library, onChange }: EnemyContext) => {
  const on = scenario.enemy.statuses ?? {};
  const statuses = [...library.statuses.values()];
  return {
    steppers: statuses
      .filter(({ id }) => on[id] !== undefined)
      .map((status) => ({
        id: status.id,
        label: status.name,
        value: on[status.id] ?? 0,
        minValue: 0,
        maxValue: mostOf(status),
        onChange: (stacks: number) => onChange(withStacks(scenario, status.id, stacks)),
      })),
    add: {
      label: 'Add a status',
      placeholder: 'Pick a status',
      options: statuses
        .filter(({ id }) => on[id] === undefined)
        .map(({ id, name }) => ({ id, label: name, ...iconOf(id, library) })),
      onChange: (id: string) => onChange(withStacks(scenario, id, 1)),
    },
  };
};

/** The enemy's level and Steel Path. */
export const levelFields = ({ scenario, onChange }: EnemyContext) => ({
  level: {
    label: 'Level',
    value: scenario.enemy.level,
    minValue: 1,
    maxValue: 9999,
    onChange: numberOrNone((level) => {
      if (level !== undefined) onChange(withEnemy(scenario, { level }));
    }),
  },
  steelPath: {
    label: 'Steel Path',
    isSelected: scenario.enemy.steelPath,
    onChange: (steelPath: boolean) => onChange(withEnemy(scenario, { steelPath })),
  },
});

/** A checkbox for each layer that can have just broken. */
export const brokenFields = ({ scenario, onChange }: EnemyContext) => {
  const broken = scenario.enemy.broken ?? [];
  return BREAKABLE.map(({ id, label }) => ({
    id,
    label,
    isSelected: broken.includes(id),
    onChange: (isBroken: boolean) => {
      const next = broken.filter((layer) => layer !== id).concat(isBroken ? [id] : []);
      onChange(withEnemy(scenario, { broken: next.length > 0 ? next : undefined }));
    },
  }));
};

/** The mission modifiers on the enemy as removable chips, and a Select that adds one. */
export const modifierFields = ({ scenario, library, onChange }: EnemyContext) => {
  const { modifiers } = scenario.enemy;
  const missions = [...library.modules.values()].filter(({ kind }) => kind === 'mission');
  const added = new Set(modifiers.map(({ moduleId }) => moduleId));
  return {
    chips: {
      label: 'Modifiers',
      items: missions
        .filter(({ id }) => added.has(id))
        .map(({ id, name }) => ({ id, label: name })),
      onRemove: (id: string) =>
        onChange(
          withEnemy(scenario, { modifiers: modifiers.filter(({ moduleId }) => moduleId !== id) }),
        ),
    },
    add: {
      label: 'Add a modifier',
      placeholder: 'Pick a modifier',
      options: missions
        .filter(({ id }) => !added.has(id))
        .map(({ id, name }) => ({ id, label: name })),
      onChange: (id: string) =>
        onChange(withEnemy(scenario, { modifiers: [...modifiers, { moduleId: id }] })),
    },
  };
};
