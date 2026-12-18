import '@vitest/web-worker';

import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import { scenarioSchema } from '@abacus/data/schema/scenario';
import { scenario } from '@abacus/data/testing/fixtures';
import { fightDps } from '@abacus/engine';

import { felarxRiven, userModules } from '@/testing/userRiven';

import { connectEngine } from './connectEngine';
import { dpsOf } from './gains';

/** One Worker, its fights in batches on it alone: the polyfill can't start several at once. */
const engine = connectEngine(
  new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' }),
);

const braton = {
  ...scenario,
  build: { ...scenario.build, weaponId: 'braton', modules: [{ moduleId: 'serration' }] },
  enemy: { ...scenario.enemy, id: 'neutral-dummy' },
  aim: { head: 0, body: 1 },
};

/** Those whose body the wiki's parts table gives 0x: only their weak points take damage. */
const BODY_IMMUNE = new Set([
  ...['councilor-vay-hek', 'general-sargas-ruk', 'jordas-golem', 'lephantis', 'oculyst', 'sprag'],
  ...['the-severed-warden', 'the-severed-warden-eximus', 'venkra-tel'],
]);

const evaluated = async (input: unknown) => {
  const reply = must(await engine.evaluate(input), 'Nothing newer came along');
  if (reply.status !== 'evaluated') throw new Error(JSON.stringify(reply));
  return reply.result;
};

describe('the engine in a Web Worker', () => {
  it('lists the real library’s weapons and the mods that fit them', async () => {
    const { weapons } = await engine.catalog();
    expect(weapons.length).toBeGreaterThan(300);
    const ids = weapons.map(({ id }) => id);
    expect(ids).toContain('gram-prime');
    expect(ids).toContain('exalted-umbra-blade');
    const modsOf = (id: string) =>
      weapons.find((weapon) => weapon.id === id)?.modules.map((module) => module.id) ?? [];
    expect(modsOf('braton')).toContain('serration');
    expect(modsOf('braton')).not.toContain('hornet-strike');
    expect(modsOf('lex')).toContain('hornet-strike');
    expect(modsOf('amprex')).toContain('sinister-reach');
    expect(modsOf('braton')).not.toContain('sinister-reach');
  });

  it('sends the library itself, its maps whole', async () => {
    const library = await engine.library();
    expect(library.weapons.get('felarx')?.name).toBe('Felarx');
    expect(library.enemies.get('lancer')?.name).toBe('Lancer');
  });

  it('gives the expected fight’s DPS, and without each module, as the build without it fights', async () => {
    const library = await engine.library();
    const dpsIn = (input: unknown) => dpsOf(fightDps(scenarioSchema.parse(input), library));
    const full = must(dpsIn(braton), 'The dummy lasts the fight');
    const bare = must(dpsIn({ ...braton, build: { ...braton.build, modules: [] } }), 'Nor bare');
    expect(await engine.gains(braton)).toEqual({ status: 'gained', dps: full, without: [bare] });
    expect(bare).toBeLessThan(full);
    expect(await engine.gains({})).toMatchObject({ status: 'invalid' });
  });

  it('lists the real library’s enemies, each of which a Braton hurts on the body but some', async () => {
    const { targets } = await engine.catalog();
    expect(targets.map(({ id }) => id)).toContain('techrot-obsolyte');
    expect(targets).toHaveLength(486);
    for (const { id } of targets) {
      const { perShot, enemy } = await evaluated({ ...braton, enemy: { ...braton.enemy, id } });
      expect(perShot > 0, id).toBe(!id.endsWith('-spectral') && !BODY_IMMUNE.has(id));
      expect(enemy === undefined).toBe(id === 'neutral-dummy');
    }
  });

  it('sends a result back whole, maps and infinities included', async () => {
    const { perShot, trace, byAttack } = await evaluated(braton);
    expect(perShot).toBeCloseTo(24.75 * 2.65 * (1 + 0.12 * ((205 * 32) / 4095 - 1)), 9);
    expect(trace[0]?.perType).toBeInstanceOf(Map);
    expect(byAttack[0]?.rates.shotsPerMagazine).toBe(45);
    const penta = { ...braton, build: { ...braton.build, weaponId: 'penta' } };
    expect((await evaluated(penta)).byAttack[0]?.shots).toHaveLength(2);
  });

  it('says what is wrong with a scenario', async () => {
    expect(await engine.evaluate({ ...braton, mode: 'average' })).toEqual({
      status: 'invalid',
      problems: [expect.stringMatching(/^mode: /)],
    });
    expect(await engine.evaluate('braton')).toMatchObject({ status: 'invalid' });
  });

  it('says what went wrong', async () => {
    const build = { ...braton.build, weaponId: 'nothing' };
    const message = 'No weapon "nothing"';
    expect(await engine.evaluate({ ...braton, build })).toEqual({ status: 'failed', message });
  });

  it('answers the newest of several scenarios at once', async () => {
    const replies = await Promise.all([braton, braton, braton].map(engine.evaluate));
    expect(replies.map((reply) => reply?.status)).toEqual([undefined, undefined, 'evaluated']);
  });

  it('fights over time in Monte Carlo, in batches, telling its progress after each', async () => {
    const heard: number[] = [];
    const fight = { ...braton, mode: 'montecarlo', runs: 3, duration: 2 };
    const reply = await engine.simulate(fight, (done) => heard.push(done));
    if (reply?.status !== 'simulated') throw new Error(JSON.stringify(reply));
    expect(heard[0]).toBe(1);
    expect(heard.at(-1)).toBe(3);
    expect(reply.result.spread).toMatchObject({ runs: 3, seed: 1 });
    expect(reply.result.direct).toBeGreaterThan(0);
  });

  it('says what is wrong with a fight’s scenario', async () => {
    expect(await engine.simulate({ ...braton, mode: 'average' })).toMatchObject({
      status: 'invalid',
    });
  });

  it('loads the user’s items with the library’s, and refuses a file loadLibrary refuses', async () => {
    const felarx = { ...braton, build: { ...braton.build, weaponId: 'felarx', modules: [] } };
    const withRiven = {
      ...felarx,
      build: { ...felarx.build, modules: [{ moduleId: felarxRiven.id }] },
    };
    const bare = await evaluated(felarx);
    expect((await evaluated(withRiven)).burstDps).toBe(bare.burstDps);
    const loaded = await engine.userFiles([userModules(felarxRiven)]);
    expect(loaded.status === 'loaded' && loaded.library.modules.has(felarxRiven.id)).toBe(true);
    expect((await evaluated(withRiven)).burstDps).toBeGreaterThan(bare.burstDps);
    const refused = await engine.userFiles([userModules({ ...felarxRiven, kind: 'trinket' })]);
    expect(refused).toEqual({
      status: 'invalid',
      errors: [expect.stringContaining('user/mods/mods.json: items[0].kind')],
    });
    expect((await engine.library()).modules.has(felarxRiven.id)).toBe(true);
    await engine.userFiles([]);
    expect((await engine.library()).modules.has(felarxRiven.id)).toBe(false);
  });
});
