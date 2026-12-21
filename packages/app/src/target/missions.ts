import type { Library } from '@abacus/data/load/library';
import type { Formed, RosterEntry } from '@abacus/data/schema/group';
import type { Scenario } from '@abacus/data/schema/scenario';

import { formedIn, withGroup } from './group';

/** A kind of a mission's roster, and whether its share or count is an estimate: no source gives one. */
type Kind = RosterEntry & { readonly isEstimate: boolean };

/**
 * A mission a battle group can start from (ABA-105): its enemies and how they stand, their level and
 * Steel Path. The engine never reads one, so the app keeps them, not the library.
 */
export type Mission = {
  readonly id: string;
  readonly name: string;
  /** The wiki's page of the mission, which says who fights in it. */
  readonly source: string;
  readonly level: number;
  readonly steelPath: boolean;
  readonly group: Omit<Formed, 'roster'> & { readonly roster: readonly Kind[] };
};

const estimate = (entry: RosterEntry): Kind => ({ ...entry, isEstimate: true });

/**
 * Tuvul Commons on the Zariman, level 50 to 55, as the Kuva Grineer hold it: its Juno Corpus are
 * mostly missing from the library. Each purged Exolizer spawns a Thrax Centurion, and Legatus come
 * as the mission goes on; who else comes, and how many, no source says.
 */
const VOID_CASCADE: Mission = {
  id: 'void-cascade',
  name: 'Void Cascade',
  source: 'https://wiki.warframe.com/w/Void_Cascade',
  level: 53,
  steelPath: false,
  group: {
    formation: 'packs',
    count: 24,
    roster: [
      { id: 'thrax-centurion', count: 1, isEstimate: false },
      estimate({ id: 'thrax-legatus', count: 1 }),
      estimate({ id: 'kuva-lancer-eximus', count: 1 }),
      estimate({ id: 'kuva-lancer', share: 0.25 }),
      estimate({ id: 'kuva-trooper', share: 0.15 }),
      estimate({ id: 'kuva-elite-lancer', share: 0.1 }),
      estimate({ id: 'kuva-scorch', share: 0.1 }),
      estimate({ id: 'kuva-butcher', share: 0.1 }),
      estimate({ id: 'kuva-heavy-gunner', share: 0.1 }),
      estimate({ id: 'kuva-bombard', share: 0.05 }),
      estimate({ id: 'kuva-napalm', share: 0.05 }),
      estimate({ id: 'kuva-hellion', share: 0.05 }),
      estimate({ id: 'kuva-seeker', share: 0.05 }),
    ],
    targeting: { rule: 'density', radius: 5 },
  },
};

/**
 * Lastbloom Lounge to Elder Rustgarden on Fornax, level 70 to 75, as a phase's hit squad comes: four
 * Eximus (Pavel) of any kind. Clotholysts keep to the Lounge and Raknolysts to the Rustgarden (their
 * Codex entries); who else comes, and how many, no source says.
 */
const MAYHEM: Mission = {
  id: 'mayhem',
  name: 'Mayhem',
  source: 'https://wiki.warframe.com/w/Mayhem',
  level: 73,
  steelPath: false,
  group: {
    formation: 'packs',
    count: 24,
    roster: [
      estimate({ id: 'drowner-clotholyst-eximus', count: 1 }),
      estimate({ id: 'drowner-raknolyst-eximus', count: 1 }),
      estimate({ id: 'drowner-alkonost-eximus', count: 1 }),
      estimate({ id: 'drowner-soldato-eximus', count: 1 }),
      estimate({ id: 'drowner-soldato', share: 0.35 }),
      estimate({ id: 'drowner-brachiolyst', share: 0.15 }),
      estimate({ id: 'drowner-clotholyst', share: 0.1 }),
      estimate({ id: 'drowner-raknolyst', share: 0.1 }),
      estimate({ id: 'drowner-summulyst', share: 0.1 }),
      estimate({ id: 'drowner-stevidact', share: 0.1 }),
      estimate({ id: 'drowner-alkonost', share: 0.05 }),
      estimate({ id: 'drowner-aeroglabe', share: 0.05 }),
    ],
    targeting: { rule: 'density', radius: 5 },
  },
};

/** A mission on the Steel Path, its level 100 higher. */
const onSteelPath = (mission: Mission): Mission => ({
  ...mission,
  id: `${mission.id}-sp`,
  name: `${mission.name}, Steel Path`,
  level: mission.level + 100,
  steelPath: true,
});

/** The missions a group can start from, each on the Steel Path too. */
export const MISSIONS: readonly Mission[] = [VOID_CASCADE, MAYHEM].flatMap((mission) => [
  mission,
  onSteelPath(mission),
]);

/** A mission's group as a scenario holds it: what is an estimate is the picker's to say. */
const formedOf = ({ group }: Mission): Formed => ({
  ...group,
  roster: group.roster.map((kind) =>
    'share' in kind ? { id: kind.id, share: kind.share } : { id: kind.id, count: kind.count },
  ),
});

/** The scenario against a mission's group, at its level and Steel Path, with no modifiers. */
export const withMission = (scenario: Scenario, mission: Mission, library: Library): Scenario => {
  const { level, steelPath } = mission;
  const enemy = { ...scenario.enemy, level, steelPath, modifiers: [] };
  return withGroup({ ...scenario, enemy }, formedOf(mission), library);
};

const isSame = (one: unknown, other: unknown) => JSON.stringify(one) === JSON.stringify(other);

/** The mission the scenario still equals: after any change to what it filled in, none. */
export const missionOf = (scenario: Scenario): Mission | undefined => {
  const { level, steelPath, modifiers } = scenario.enemy;
  const group = formedIn(scenario);
  return MISSIONS.find(
    (mission) =>
      mission.level === level &&
      mission.steelPath === steelPath &&
      modifiers.length === 0 &&
      isSame(formedOf(mission), group),
  );
};
