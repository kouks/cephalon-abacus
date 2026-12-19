import { describe, expect, it } from 'vitest';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

/** Every status's effects, by its id. */
const effects = [...library.statuses.values()].flatMap(({ id, effects = [] }) =>
  effects.map((effect) => ({ id, ...effect })),
);

describe('statuses.json', () => {
  it('has every status a damage type procs, and those only attacks force', () => {
    const procs = [...library.damageTypes.values()].flatMap(({ proc }) =>
      proc === undefined ? [] : [proc],
    );
    const others = [...library.statuses.keys()].filter((id) => !procs.includes(id));
    expect(procs.every((proc) => library.statuses.has(proc))).toBe(true);
    expect(others).toEqual(['microwave', 'lifted', 'knockdown', 'ragdoll', 'stun']);
  });

  it.each([
    [0, 92],
    [1, 154],
    [2, 211],
  ])(
    'lifts at combo tier %i for the %i frames T-72 timed at 60 fps, to 5 frames',
    (tier, frames) => {
      const { duration = 0, perComboTier = 0 } = library.statuses.get('lifted') ?? {};
      expect(Math.abs(duration + tier * perComboTier - frames / 60)).toBeLessThan(5 / 60);
    },
  );

  /** Checked against the wiki's status pages for Update 44 (BIBLE §8). */
  it('has the wiki’s stacks and durations', () => {
    const table = [...library.statuses.values()].map((status) => {
      const { id, duration, perComboTier, stacking, confidence } = status;
      const grows = perComboTier === undefined ? '' : ` + ${perComboTier} s a combo tier`;
      return [
        id,
        duration === undefined ? 'until it dies' : `${duration} s${grows}`,
        stacking.kind === 'capped' ? `most ${stacking.most}` : stacking.kind,
        confidence,
      ].join(' | ');
    });
    expect(table).toMatchInlineSnapshot(`
      [
        "knockback | 6 s | most 5 | W",
        "weakened | 10 s | most 5 | W",
        "bleed | 6 s | independent | W",
        "ignite | 6 s | merged | W",
        "freeze | 6 s | most 10 | W",
        "tesla-chain | 6 s | independent | W",
        "poison | 6 s | independent | W",
        "detonate | 1.5 s | independent | W",
        "corrosion | 8 s | most 10 | W",
        "gas-cloud | 6 s | most 10 | W",
        "disrupt | 6 s | most 10 | W",
        "confusion | 12 s | most 10 | W",
        "virus | 6 s | most 10 | W",
        "bullet-attractor | 3 s | independent | C",
        "status-vulnerability | 8 s | most 10 | W",
        "bind | 8 s | most 10 | W?",
        "marrow | 8 s | most 8 | W?",
        "rend | 8 s | most 10 | W?",
        "microwave | until it dies | independent | C",
        "lifted | 1.5 s + 1 s a combo tier | most 1 | C",
        "knockdown | 3 s | most 1 | C",
        "ragdoll | 3 s | most 1 | C",
        "stun | 3 s | most 1 | C",
      ]
    `);
  });

  /** What each does to the hits that meet the enemy, by its stacks: the wiki's status pages (BIBLE §8). */
  it('has the wiki’s effects on hits', () => {
    const table = effects.map(({ id, bucket, op, first, more, atMost, scope, ramp }) =>
      [
        id,
        `${bucket} ${op}`,
        `${first} then ${more} a stack`,
        atMost === undefined ? 'no most' : `${atMost} at the most`,
        scope === undefined ? 'every hit' : scope.join(', '),
        ramp === undefined
          ? 'at once'
          : `in ${ramp.steps} steps of ${ramp.every} s, back in steps of ${ramp.back} s`,
      ].join(' | '),
    );
    expect(table).toMatchInlineSnapshot(`
      [
        "weakened | crit.chanceFlat ADD | 0.05 then 0.05 a stack | no most | direct | at once",
        "ignite | enemy.armor MULTIPLY | -0.5 then 0 a stack | no most | every hit | in 4 steps of 0.5 s, back in steps of 1.5 s",
        "freeze | crit.damageFlat ADD | 0.1 then 0.05 a stack | 1 at the most | direct | at once",
        "corrosion | enemy.armor MULTIPLY | -0.26 then -0.06 a stack | no most | every hit | at once",
        "disrupt | enemy.shield STACKING_MULTIPLY | 1 then 0.25 a stack | no most | every hit | at once",
        "virus | enemy.health STACKING_MULTIPLY | 1 then 0.25 a stack | no most | every hit | at once",
        "status-vulnerability | enemy.status STACKING_MULTIPLY | 0.1 then 0.1 a stack | no most | every hit | at once",
      ]
    `);
  });

  /** How the DoTs tick: the wiki's Damage over Time and Damage/Calculation pages (BIBLE §8). */
  it('has the wiki’s ticks', () => {
    const table = [...library.statuses.values()].flatMap(({ id, dot }) =>
      dot === undefined
        ? []
        : [
            [
              id,
              `${dot.coefficient} of the seed`,
              `from ${dot.delay} s`,
              `as ${dot.dealsAs}`,
              dot.scaledBy === undefined ? 'no element' : `raised by ${dot.scaledBy}`,
              dot.reach === undefined ? 'one target' : `${dot.reach} m`,
              dot.ticksTogether === true ? 'stacks together' : 'each on its own',
              ...(dot.lingers === true ? ['outlives its enemy'] : []),
              ...(dot.fuse === undefined
                ? []
                : [
                    `goes off once, all at ${dot.fuse.goesOffAt}, ${dot.fuse.burst} of the seed to others in ${dot.fuse.reach} m`,
                  ]),
            ].join(' | '),
          ],
    );
    expect(table).toMatchInlineSnapshot(`
      [
        "bleed | 0.35 of the seed | from 1 s | as cinematic | no element | one target | each on its own",
        "ignite | 0.5 of the seed | from 1 s | as heat | raised by heat | one target | stacks together",
        "tesla-chain | 0.5 of the seed | from 0 s | as electricity | raised by electricity | 3 m | stacks together",
        "poison | 0.5 of the seed | from 1 s | as toxin | raised by toxin | one target | each on its own",
        "detonate | 0.3 of the seed | from 0 s | as blast | no element | one target | each on its own | goes off once, all at 10, 3 of the seed to others in 5 m",
        "gas-cloud | 0.5 of the seed | from 0 s | as gas | raised by gas | 3 m | stacks together | outlives its enemy",
      ]
    `);
  });
});
