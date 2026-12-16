import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

type Setup = { readonly weaponId: string; readonly moduleIds: readonly string[]; combo?: number };

/** A weapon's first hit at the body of a level 1 Lancer. */
const hitOf = ({ weaponId, moduleIds, combo }: Setup) => {
  const metrics = buildMetrics(
    scenarioSchema.parse({
      ...scenario,
      build: {
        ...scenario.build,
        weaponId,
        modules: moduleIds.map((moduleId) => ({ moduleId })),
        ...(combo === undefined ? {} : { combo }),
      },
      enemy: { ...scenario.enemy, id: 'lancer', level: 1 },
      aim: { head: 0, body: 1 },
    }),
    library,
  );
  return must(metrics.byAttack[0]?.shots[0]?.shot.hits[0], 'A hit').hit;
};

/** A weapon's attack, built at the body of a level 1 Lancer. */
const attackOf = ({ weaponId, moduleIds }: Setup, attackId: string) =>
  must(
    buildMetrics(
      scenarioSchema.parse({
        ...scenario,
        build: {
          ...scenario.build,
          weaponId,
          modules: moduleIds.map((moduleId) => ({ moduleId })),
        },
        enemy: { ...scenario.enemy, id: 'lancer', level: 1 },
        aim: { head: 0, body: 1 },
      }),
      library,
    ).byAttack.find((each) => each.attackId === attackId),
    'The attack',
  );

const tierShares = (setup: Setup) =>
  hitOf(setup).tiers.map(({ tier, chance }) => [tier, Number(chance.toFixed(6))]);
const critChance = (setup: Setup) =>
  hitOf(setup).tiers.reduce((sum, { tier, chance }) => (tier > 0 ? sum + chance : sum), 0);
const critSources = (setup: Setup) =>
  must(
    hitOf(setup).trace.factors.find(({ name }) => name === 'crit'),
    'A crit factor',
  ).effects.map(({ source }) => source.name);

const VIGILANTE = [
  'vigilante-armaments',
  'vigilante-fervor',
  'vigilante-offense',
  'vigilante-supplies',
  'vigilante-pursuit',
  'vigilante-vigor',
];
const GLADIATOR = [
  'gladiator-might',
  'gladiator-rush',
  'gladiator-vice',
  'gladiator-aegis',
  'gladiator-finesse',
  'gladiator-resolve',
];

describe('the Vigilante set (BIBLE §7, ABA-127)', () => {
  it('raises 5% of crits a tier a piece: 30% with all six', () => {
    const plain = critChance({ weaponId: 'braton', moduleIds: [] });
    const two = tierShares({ weaponId: 'braton', moduleIds: VIGILANTE.slice(4) });
    expect(two.slice(1)).toEqual([
      [1, Number((plain * 0.9).toFixed(6))],
      [2, Number((plain * 0.1).toFixed(6))],
    ]);
    const all = critChance({ weaponId: 'braton', moduleIds: VIGILANTE });
    expect(tierShares({ weaponId: 'braton', moduleIds: VIGILANTE })).toContainEqual([
      2,
      Number((all * 0.3).toFixed(6)),
    ]);
  });

  it('is named in the crit factor', () => {
    expect(critSources({ weaponId: 'braton', moduleIds: VIGILANTE })).toContain('Vigilante Set');
  });
});

describe('the Gladiator set (BIBLE §12, ABA-127)', () => {
  it('adds 10% crit chance a piece per combo tier, beside Blood Rush', () => {
    const at = (moduleIds: readonly string[]) =>
      critChance({ weaponId: 'heat-dagger', moduleIds, combo: 40 });
    const pieces = GLADIATOR.slice(3);
    const base = at(pieces);
    // 3x is combo tier 2: Blood Rush's 40% and three pieces' 30% each count twice.
    expect(at([...pieces, 'blood-rush']) / base).toBeCloseTo((1 + 0.6 + 0.8) / 1.6, 9);
    expect(at(GLADIATOR) / base).toBeCloseTo((1 + 1.2) / 1.6, 9);
    expect(critSources({ weaponId: 'heat-dagger', moduleIds: GLADIATOR, combo: 40 })).toContain(
      'Gladiator Set',
    );
  });
});

describe('the sets ABA-511 adds, from their pages', () => {
  it('Nira: +150% slam damage a piece, beside Seismic Wave', () => {
    const slamOf = (moduleIds: readonly string[]) =>
      must(attackOf({ weaponId: 'lesion', moduleIds }, 'slam').shots[0], 'A shot').shot.total;
    const plain = slamOf([]);
    expect(slamOf(['niras-anguish', 'niras-hatred']) / plain).toBeCloseTo(1 + 3, 9);
    expect(slamOf(['niras-anguish', 'seismic-wave']) / plain).toBeCloseTo(1 + 1.5 + 2, 9);
  });

  it('Synth: holstered guns reload 5% of the magazine a second a piece', () => {
    const { stats } = attackOf({ weaponId: 'lato', moduleIds: ['synth-reflex'] }, 'normal');
    expect(stats.holsterReload.value).toBeCloseTo(0.05, 9);
  });

  it('gives the pieces of the sets whose bonus stays with the Warframe nothing more', () => {
    const at = (moduleIds: readonly string[]) => hitOf({ weaponId: 'lato', moduleIds }).total;
    expect(at(['augur-pact', ...['augur-accord', 'augur-message', 'augur-reach']])).toBeCloseTo(
      at(['augur-pact']),
      9,
    );
  });
});
