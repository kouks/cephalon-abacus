import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { SimulationResult } from '@abacus/engine';

import { libraryFiles } from '@/engine/libraryFiles';
import { layoutIn } from '@/engine/groups';
import { userLibraryOf } from '@/engine/userLibrary';
import { formatMetric } from '@/format/numbers';
import { materialOf } from '@/mods/cards';
import { inSlot, type Layout } from '@/mods/layout';
import { killLabel } from '@/results/killTime';
import { metricsOf } from '@/results/results';
import { targetWords } from '@/results/targetWords';
import type { Build } from '@/shell/builds';
import { checkedIn } from '@/shell/checkedBuilds';
import { type Link, linkOf } from '@/shell/shareLink';
import { scenarioOf, settingsOf } from '@/shell/sharedWrites';
import { formedIn } from '@/target/group';
import { makeUpOf } from '@/target/roles';

import type { FeaturedBuild } from './featuredBuilds';

/** A featured link's one build, the scenario the build screen fights, and the library with its items. */
export type FeaturedFight = {
  readonly hash: string;
  readonly build: Build;
  readonly scenario: Scenario;
  readonly library: Library;
};

/** The library without anyone's items, which names those of a link. */
const builtIn = () => {
  const loaded = userLibraryOf(libraryFiles, []);
  if (loaded.status !== 'loaded') throw new Error(loaded.errors.join('; '));
  return loaded.library;
};

const NUMBERED = [0, 1, 2, 3, 4, 5, 6, 7] as const;

/** The library with the link's items, a riven, or why it can't be: they don't load, or it lacks some of the link's. */
const libraryOf = ({ builds, files }: Link) => {
  const loaded = userLibraryOf(libraryFiles, files);
  if (loaded.status !== 'loaded')
    return `carries items that don’t load: ${loaded.errors.join('; ')}`;
  const { dropped } = checkedIn(builds, loaded.library);
  return dropped.length === 0
    ? loaded.library
    : `uses what the library lacks: ${dropped.join(', ')}`;
};

/** Why a link's builds can't be featured, if they can't: one build, fought in Monte Carlo. */
const refusalOf = ({ builds, shared }: Link['builds']) => {
  if (builds.length !== 1) return `carries ${String(builds.length)} builds, not one`;
  return shared.mode === 'montecarlo' ? undefined : 'isn’t fought in Monte Carlo';
};

/**
 * A featured link read, ready to fight as the build screen fights it: or an error that names it,
 * by its place in the list and how it starts, where it can't be read, isn't fought in Monte Carlo,
 * or uses what the library lacks.
 */
export const featuredFightOf = async (link: string, index: number): Promise<FeaturedFight> => {
  const fail = (why: string) =>
    new Error(`Featured link ${String(index + 1)} (${link.slice(0, 60)}…) ${why}`);
  const hash = link.slice(Math.max(link.indexOf('#'), 0));
  const read = await linkOf(hash, builtIn());
  if (read === undefined) throw fail('can’t be read');
  const refusal = refusalOf(read.builds);
  if (refusal !== undefined) throw fail(refusal);
  const library = libraryOf(read);
  if (typeof library === 'string') throw fail(library);
  const build = must(read.builds.builds[0], 'A featured link carries one build');
  const settings = settingsOf(read.builds.shared, build.target);
  return { hash, build, scenario: scenarioOf(settings, build.build, library), library };
};

/** A slot's mod as its tile shows it, or null where it is empty. */
const tileOf = (slots: Layout, slot: number, library: Library) => {
  const mod = library.modules.get(inSlot(slots, slot)?.moduleId ?? '');
  return mod === undefined ? null : { name: mod.name, material: materialOf(mod) };
};

/** The battle group it is fought against, if it is one. */
const groupOf = (scenario: Scenario, library: Library) => {
  const group = formedIn(scenario);
  if (group === undefined) return {};
  const makeUp = makeUpOf(layoutIn(group, scenario.distance, library));
  return {
    group: {
      formation: group.formation,
      makeUp: makeUp.map(({ role, words }) => ({ role, words })),
    },
  };
};

/** What its card shows: its name, target, median DPS and time to kill or clear, and its eight mods. */
export const featuredBuildOf = (
  { hash, build, scenario, library }: FeaturedFight,
  fight: SimulationResult,
): FeaturedBuild => {
  const metrics = metricsOf({ fight });
  const worded = (label: string) =>
    formatMetric(
      must(
        metrics.find((metric) => metric.label === label),
        `Its ${label}`,
      ),
    );
  return {
    name: build.name,
    ...(build.label !== undefined && build.label !== '' && { label: build.label }),
    target: targetWords(scenario, library),
    ...groupOf(scenario, library),
    dps: worded('DPS'),
    timeToKill: worded(killLabel(scenario.group !== undefined)),
    mods: NUMBERED.map((slot) => tileOf(build.slots, slot, library)),
    hash,
  };
};
