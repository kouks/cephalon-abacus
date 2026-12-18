import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Result, SimulationResult } from '@abacus/engine';

import { holsterRowOf } from '@/conditions/holster';
import type { GainsReply, Problem, Reply } from '@/engine/protocol';
import type { Share } from '@/graphs/series';
import { metricsOf, type Metric } from '@/results/results';
import type { Build } from '@/shell/builds';
import { letterOf } from '@/shell/buildTabs';
import {
  buffsSummaryOf,
  combatSummaryOf,
  type ConditionsTab,
  conditionalsSummaryOf,
} from '@/shell/conditionsSummary';
import { gainsOf } from '@/shell/modSlots';
import { sourceSharesOf } from '@/shell/runsSummary';
import { warframeSummaryOf } from '@/shell/warframe';
import { withBonusDamage } from '@/weapons/valence';
import { attackRowsOf, type StatRow } from '@/weapons/weaponText';

/** A compared build as the sheet shows it (ABA-407): what is known of it so far. */
export type SheetBuild = {
  readonly id: string;
  /** Its tab's letter: "A". */
  readonly letter: string;
  readonly weapon: string;
  /** The player's label, if any: "Viral crit". */
  readonly label?: string;
  /** Its build colour, 0 to 5. */
  readonly colour: number;
  /** Its headline (`metricsOf`), once the engine answers. */
  readonly metrics?: readonly Metric[];
  /** Why the engine can't answer, in RunSection's words. */
  readonly problem?: { readonly title: string; readonly detail: string };
  /** Damage by source, from its fight. */
  readonly sources?: readonly Share[];
  /** The weapon card's rows for the firing mode it fires. */
  readonly stats?: readonly StatRow[];
  /** Each mod in its slots, and what it adds to the expected fight's DPS once known: "+41%". */
  readonly mods: readonly { readonly name: string; readonly gain?: string }[];
  /** Its gains are being fought: those shown, if any, an older build's (ABA-462). */
  readonly isGainPending?: true;
  /** The line the build screen shows for each tab of the fight conditions. */
  readonly conditions: Readonly<Record<ConditionsTab, string>>;
};

/** What the engine has said of a compared build so far. */
export type ColumnAnswers = {
  readonly reply?: Reply;
  readonly gains?: GainsReply;
  /** Its gains of this scenario aren't in yet (ABA-462). */
  readonly isGainPending?: boolean;
  readonly fight?: SimulationResult;
  /** Its fight is of older settings, and none is coming until Run. */
  readonly isFightOutOfDate?: boolean;
};

type Compared = { readonly build: Build; readonly index: number; readonly colour: number };

type On = { readonly scenario: Scenario; readonly library: Library };

const problemOf = (problem: Problem) =>
  problem.status === 'invalid'
    ? { title: 'The engine can’t read this build', detail: problem.problems.join(' ') }
    : { title: 'The engine failed', detail: problem.message };

const statsOf = (result: Result, { scenario, library }: On) => {
  const weapon = library.weapons.get(scenario.build.weaponId);
  const attack = result.byAttack.find(({ attackId }) => attackId === result.attackId);
  if (weapon === undefined || attack === undefined) return undefined;
  const own = weapon.attacks.find(({ id }) => id === attack.attackId)?.damage ?? {};
  const damage = withBonusDamage(own, scenario.build.progenitor ?? weapon.progenitor);
  return attackRowsOf(attack, damage, weapon.melee !== undefined);
};

const modsOf = (build: Build, gains: GainsReply | undefined, library: Library) => {
  const ids = build.build.modules.map(({ moduleId }) => moduleId);
  const gained = gains?.status === 'gained' ? gainsOf(ids, gains.dps, gains.without) : undefined;
  return Object.values(build.slots).flatMap((mod) => {
    if (mod === undefined) return [];
    const gain = gained?.get(mod.moduleId);
    const name = library.modules.get(mod.moduleId)?.name ?? mod.moduleId;
    return [{ name, ...(gain !== undefined && { gain }) }];
  });
};

/** Whether it reloads by holstering, which the Conditionals line says where it does. */
const holsterOf = (result: Result | undefined, weaponName: string | undefined) => {
  const stats = result?.byAttack[0]?.stats;
  if (stats === undefined || weaponName === undefined) return {};
  const holster = holsterRowOf({ stats, weaponName, onChange: () => undefined });
  return holster === undefined ? {} : { holster };
};

/** The switches of the first hit, which the Conditionals line counts, as the build screen does. */
const switchesOf = (result: Result | undefined) =>
  result?.byAttack[0]?.shots[0]?.shot.hits[0]?.hit.trace.switches ?? [];

/** Each tab's line, as the build screen's ConditionsSection words it. */
const conditionsOf = (build: Build, result: Result | undefined, { scenario, library }: On) => {
  const weapon = library.weapons.get(scenario.build.weaponId);
  const switches = switchesOf(result);
  return {
    warframe: warframeSummaryOf(build.warframe ?? {}, library, build.pieces),
    combat: weapon === undefined ? '' : combatSummaryOf(scenario, weapon),
    conditionals: conditionalsSummaryOf({ switches, ...holsterOf(result, weapon?.name) }, scenario),
    buffs: buffsSummaryOf(build, library),
  };
};

/** What the engine's answers show: the headline and the weapon's rows, or why there are none. */
const answeredOf = ({ reply, fight, isFightOutOfDate = false }: ColumnAnswers, on: On) => {
  if (reply === undefined) return {};
  if (reply.status !== 'evaluated') return { problem: problemOf(reply) };
  const stats = statsOf(reply.result, on);
  return {
    metrics: metricsOf({ fight, isFightOutOfDate }),
    ...(stats !== undefined && { stats }),
  };
};

/** A compared build's column, from its place, its colour and what the engine said of it. */
export const columnOf = (
  { build, index, colour }: Compared,
  answers: ColumnAnswers,
  on: On,
): SheetBuild => {
  const { reply, fight } = answers;
  return {
    id: build.id,
    letter: letterOf(index),
    weapon: build.name,
    ...(build.label !== undefined && build.label !== '' && { label: build.label }),
    colour,
    ...answeredOf(answers, on),
    ...(fight !== undefined && { sources: sourceSharesOf(fight.summary, on.library) }),
    mods: modsOf(build, answers.gains, on.library),
    ...(answers.isGainPending === true && { isGainPending: true as const }),
    conditions: conditionsOf(build, reply?.status === 'evaluated' ? reply.result : undefined, on),
  };
};
