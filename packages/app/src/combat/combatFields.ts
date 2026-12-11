import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { sniperWords } from '@/engine/multipliers';
import { formatMultiplier } from '@/format/numbers';

import { withBuild, withScenario, zoomOf } from './combat';

/** What every field writes to: the scenario, and where a change goes. */
export type FieldContext = {
  readonly scenario: Scenario;
  readonly weapon: Weapon;
  readonly onChange: (scenario: Scenario) => void;
};

/** A field's change, where a cleared field (NaN) is no value. */
export const numberOrNone = (handle: (value: number | undefined) => void) => (value: number) => {
  handle(Number.isNaN(value) ? undefined : value);
};

/** Ability strength, kills elsewhere and the fight's length: every weapon has them. */
export const everyWeaponFields = ({ scenario, onChange }: FieldContext) => ({
  strength: {
    label: 'Ability strength',
    unit: 'percent' as const,
    value: scenario.build.abilityStrength ?? 1,
    minValue: 0.01,
    step: 0.01,
    onChange: numberOrNone((abilityStrength) => {
      onChange(withBuild(scenario, { abilityStrength }));
    }),
  },
  killRate: {
    label: 'Kills elsewhere',
    description: 'On-kill bonuses count them',
    unit: 'perSecond' as const,
    value: scenario.killRate ?? 0,
    minValue: 0,
    step: 0.1,
    onChange: numberOrNone((killRate) => {
      onChange(withScenario(scenario, { killRate: killRate === 0 ? undefined : killRate }));
    }),
  },
  duration: {
    label: 'Fight length',
    unit: 'second' as const,
    value: scenario.duration,
    minValue: 1,
    onChange: numberOrNone((duration) => {
      if (duration !== undefined) onChange(withScenario(scenario, { duration }));
    }),
  },
});

const zoomField = ({ scenario, weapon, onChange }: FieldContext) => {
  const levels = weapon.zoomLevels ?? [];
  const zoom = zoomOf(scenario.build, weapon);
  if (levels.length === 0) return undefined;
  return {
    label: 'Zoom',
    options: levels.map((level) => ({
      id: String(level.zoom),
      label: formatMultiplier(level.zoom),
    })),
    value: String(zoom ?? levels[0]?.zoom),
    onChange: (id: string) => {
      onChange(withBuild(scenario, { aiming: Number(id) }));
    },
    ...(zoom === undefined && { disabledReason: 'Aim to zoom' }),
  };
};

/** Aiming, and a scoped gun's zoom level: a gun's alone. */
export const aimingFields = (context: FieldContext) => {
  const { scenario, weapon, onChange } = context;
  if (weapon.melee !== undefined) return undefined;
  return {
    aiming: {
      label: 'Aiming',
      isSelected: zoomOf(scenario.build, weapon) !== undefined || scenario.build.aiming === true,
      onChange: (isAiming: boolean) => {
        onChange(withBuild(scenario, { aiming: isAiming ? true : undefined }));
      },
    },
    zoom: zoomField(context),
  };
};

/** Whether the fight swaps to an Incarnon weapon's form whenever it can: such a weapon's alone. */
export const incarnonField = ({ scenario, weapon, onChange }: FieldContext) =>
  weapon.incarnon === undefined
    ? undefined
    : {
        label: 'Incarnon form',
        isSelected: scenario.build.incarnonForm === true,
        onChange: (isUsed: boolean) => {
          onChange(withBuild(scenario, { incarnonForm: isUsed ? true : undefined }));
        },
      };

/** A sniper rifle's shot combo, in hits, which counts only while aiming. */
export const sniperField = ({ scenario, weapon, onChange }: FieldContext) => {
  const { sniperCombo } = weapon;
  if (sniperCombo === undefined) return undefined;
  const hits = scenario.build.sniperCombo ?? 0;
  const isAiming = scenario.build.aiming !== undefined && scenario.build.aiming !== false;
  const words = sniperWords(hits, sniperCombo.minHits);
  return {
    label: 'Sniper combo',
    description: isAiming ? words : `${words}, once aiming`,
    value: hits,
    minValue: 0,
    onChange: numberOrNone((count) => {
      onChange(withBuild(scenario, { sniperCombo: count }));
    }),
  };
};
