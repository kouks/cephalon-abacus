import type { Scenario } from '@abacus/data/schema/scenario';

import { comboMultiplierOf } from '@/engine/multipliers';
import { formatMultiplier } from '@/format/numbers';

import {
  attackOf,
  INPUTS,
  isHeavy,
  isNormal,
  type MeleeContext,
  type Mode,
  modeLabel,
  pickedCombo,
  slottedOf,
} from './meleeSetup';

type Build = Scenario['build'];

/** A mode's name for the button: "Normal attack", "Heavy attack", "Heavy slam", "Throw". */
const attackTitle = (mode: Mode | undefined) => {
  if (mode === undefined) return 'Normal attack';
  const label = modeLabel(mode);
  return label.includes(' ') ? label : `${label}${mode.name.endsWith(' Attack') ? ' attack' : ''}`;
};

/**
 * The stance, or "No stance", with the normal attack; the heavy rule; and the starting combo above
 * 1x, which a heavy attack or heavy slam always names.
 */
const stanceWords = (build: Build, context: MeleeContext) =>
  isNormal(build, context) ? [slottedOf(build, context)?.name ?? 'No stance'] : [];

/** "Heavy at 12x", or "Heavy to activate Incarnon" for one only to turn the form on (ABA-386). */
const heavyAtWords = ({ heavyAt }: Build) => {
  if (heavyAt === undefined) return [];
  return [heavyAt === 'form' ? 'Heavy to activate Incarnon' : `Heavy at ${String(heavyAt)}x`];
};

/** The heavy rule, and "Heavy on Tennokai" where a Tennokai mod is on the build (ABA-428). */
const heavyWords = (build: Build, { hasTennokai }: MeleeContext) => [
  ...heavyAtWords(build),
  ...(hasTennokai && build.heavyOnOpportunity === true ? ['Heavy on Tennokai'] : []),
];

const detailOf = (build: Build, context: MeleeContext) => {
  const heavy = isHeavy(build, context);
  const multiplier = comboMultiplierOf(build.combo ?? 0, context.weapon);
  return [
    ...stanceWords(build, context),
    ...(heavy ? [] : heavyWords(build, context)),
    ...(multiplier > 1 || heavy ? [`From a ${formatMultiplier(multiplier)} combo`] : []),
  ].join(' · ');
};

/**
 * What the column's button says (ABA-383): what is swung, "Forward combo" where a combo is picked or
 * else the attack, and under it the rest of the setup.
 */
export const buttonLines = (build: Build, context: MeleeContext) => {
  const combo = pickedCombo(build, context);
  return {
    title: combo === undefined ? attackTitle(attackOf(build, context)) : `${INPUTS[combo]} combo`,
    detail: detailOf(build, context),
  };
};
