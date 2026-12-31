import type { Scenario } from '@abacus/data/schema/scenario';
import type { ComboInput, Stance } from '@abacus/data/schema/stance';
import type { Weapon } from '@abacus/data/schema/weapon';

type Build = Scenario['build'];

/** The share of melee hits that land on the head, where a build doesn't say (ABA-383). */
export const MELEE_HEADSHOTS = 0.15;

/** Where a build's melee hits land, wherever a gun aims: on the head as often as it says (ABA-661). */
export const meleeAim = (headshots = MELEE_HEADSHOTS) => ({ head: headshots, body: 1 - headshots });

/** Metres a melee player stands from its target, whatever a gun's distance: within every reach (ABA-620). */
export const MELEE_DISTANCE = 1;

/** A firing mode as the engine names it: `Result.byAttack`'s id and name. */
export type Mode = { readonly attackId: string; readonly name: string };

/**
 * What a melee build is set up from: its weapon, its firing modes, every stance there is, and whether
 * a module on the build turns Tennokai on (ABA-428).
 */
export type MeleeContext = {
  readonly weapon: Weapon;
  readonly modes: readonly Mode[];
  readonly stances: readonly Stance[];
  readonly hasTennokai: boolean;
};

/** What the stances are picked from: the weapon and every stance there is. */
export type Stances = Pick<MeleeContext, 'weapon' | 'stances'>;

export const INPUTS: Readonly<Record<ComboInput, string>> = {
  neutral: 'Neutral',
  forward: 'Forward',
  block: 'Block',
  'forward-block': 'Forward block',
};

const sentenceCase = (text: string) =>
  text.length === 0 ? text : `${text.charAt(0)}${text.slice(1).toLowerCase()}`;

/** A firing mode's name without " Attack", in sentence case: "Normal", "Heavy slam", "Throw". */
export const modeLabel = ({ name }: Mode) => sentenceCase(name.replace(/ Attack$/, ''));

/** The class's combos without a stance: its `stanceless-<class>` entry, if the library has one. */
export const stancelessOf = ({ weapon, stances }: Stances) =>
  stances.find(
    (stance) => stance.stanceless === true && stance.class === weapon.melee?.stanceClass,
  );

/** The named stances the weapon's class can take, not a weapon's own combos (ABA-448). */
export const namedStancesOf = ({ weapon, stances }: Stances) =>
  stances.filter(
    (stance) =>
      stance.stanceless !== true &&
      stance.weapon === undefined &&
      stance.class === weapon.melee?.stanceClass,
  );

/** The named stance in the slot, or none: the class's own combos are no stance. */
export const slottedOf = (build: Build, context: Stances) =>
  namedStancesOf(context).find(({ id }) => id === build.stance?.id);

/** The combos the build swings from: its stance's, or the class's own, and the weapon's own instead. */
export const combosOf = (build: Build, context: MeleeContext) => {
  const own = context.stances.find((stance) => stance.weapon === context.weapon.id)?.combos ?? [];
  const combos = (slottedOf(build, context) ?? stancelessOf(context))?.combos ?? [];
  return combos.map((combo) => own.find(({ input }) => input === combo.input) ?? combo);
};

/** Whether its combos are worth a choice: some input swings another combo than the rest. */
export const combosDiffer = (combos: readonly Stance['combos'][number][]) =>
  new Set(combos.map(({ swings }) => JSON.stringify(swings))).size > 1;

/** The firing mode the build swings: its own, or the weapon's first. */
export const attackOf = (build: Build, { modes }: MeleeContext) =>
  modes.find(({ attackId }) => attackId === build.attackId) ?? modes[0];

/** Whether the build swings the normal attack, the weapon's first mode, which alone swings a combo. */
export const isNormal = (build: Build, context: MeleeContext) =>
  attackOf(build, context)?.attackId === context.modes[0]?.attackId;

/** Whether the build swings a heavy attack or heavy slam, which do no heavy attack of their own. */
export const isHeavy = (build: Build, context: MeleeContext) => {
  const id = attackOf(build, context)?.attackId;
  return context.weapon.attacks.some(
    (attack) => attack.id === id && attack.flags?.includes('heavy'),
  );
};

/** Whether a heavy attack at its multiplier turns the weapon's Incarnon form on: Innodem's (ABA-386). */
export const hasMeleeForm = ({ weapon }: Pick<MeleeContext, 'weapon'>) =>
  weapon.incarnon?.charge.source === 'heavyAtCombo';

/** The combo swung, where the dialog offers a choice of them. */
export const pickedCombo = (build: Build, context: MeleeContext) =>
  isNormal(build, context) && combosDiffer(combosOf(build, context))
    ? build.stance?.combo
    : undefined;
