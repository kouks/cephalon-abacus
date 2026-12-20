import { describe, expect, it } from 'vitest';

import type { Weapon } from '#data/schema/weapon.ts';

import { realAttack, seedWeapons } from './realAttack.ts';

const compose = (weaponId: string, attackId: string, modules: readonly string[] = []) =>
  realAttack(weaponId, attackId, { modules }).composition;

const describeDamage = ({ id, name, attacks }: Weapon) =>
  attacks.map((attack) => {
    const { moddedBase, types } = compose(id, attack.id);
    const each = [...types].map(([type, { damage, ratio }]) => {
      const raw = Number((ratio * moddedBase.value).toFixed(2));
      return `${type} ${raw} to ${Number(damage.toFixed(2))}`;
    });
    return `${name}, ${attack.name}: ${each.join(', ')}`;
  });

describe('the seed weapons', () => {
  it('have damage for every type, before and after quantization', () => {
    expect(seedWeapons.flatMap(describeDamage)).toMatchInlineSnapshot(`
      [
        "Braton, Normal Attack: impact 7.92 to 8.25, puncture 7.92 to 8.25, slash 8.16 to 8.25",
        "Soma Prime, Fully Spooled: impact 1.2 to 1.13, puncture 4.8 to 4.88, slash 6 to 6",
        "Tigris Prime, Normal Attack: impact 19.5 to 18.28, puncture 19.5 to 18.28, slash 156 to 158.44",
        "Hek, Normal Attack: impact 11.25 to 11.72, puncture 48.75 to 49.22, slash 15 to 14.06",
        "Felarx, Normal Attack: impact 38 to 35.63, puncture 68.4 to 71.25, slash 83.6 to 83.13",
        "Phenmor, Normal Attack: puncture 42 to 43.75, slash 98 to 96.25",
        "Torid, Grenade Impact: toxin 100 to 100",
        "Torid, Poison Cloud: toxin 40 to 40",
        "Vectis, Normal Attack: impact 90 to 91.41, puncture 78.75 to 77.34, slash 56.25 to 56.25",
        "Vectis Prime, Normal Attack: impact 140 to 142.19, puncture 157.5 to 153.13, slash 52.5 to 54.69",
        "Paris, Uncharged Shot: impact 8 to 10, puncture 120 to 120, slash 32 to 30",
        "Paris, Charged Shot: impact 16 to 20, puncture 256 to 260, slash 48 to 50",
        "Burston, Normal Attack: impact 10 to 10.31, puncture 10 to 10.31, slash 10 to 10.31",
        "Amprex, Normal Attack: electricity 22 to 22",
        "Penta, Grenade Impact: impact 75 to 75",
        "Penta, Grenade Detonation: blast 350 to 350",
        "Nagantaka Prime, Semi-Auto: impact 1.73 to 0, puncture 15.57 to 16.22, slash 155.7 to 156.78",
        "Nagantaka Prime, Burst Shot: impact 1.73 to 0, puncture 15.57 to 16.22, slash 155.7 to 156.78",
        "Kohm, Fully Spooled: impact 6 to 5.63, puncture 6 to 5.63, slash 18 to 17.81",
        "Kuva Kohm, Fully Spooled: impact 4 to 3.75, puncture 4 to 3.75, slash 12 to 11.88",
        "Lex, Normal Attack: impact 13 to 12.19, puncture 104 to 105.63, slash 13 to 12.19",
        "Kuva Nukor, Normal Attack: radiation 21 to 21, magnetic 12.6 to 12.6",
        "Laetum, Normal Attack: impact 64 to 65, slash 96 to 95",
        "Gram Prime, Normal Attack: impact 60 to 56.25, puncture 15 to 18.75, slash 225 to 225",
        "Gram Prime, Heavy Attack: impact 360 to 337.5, puncture 90 to 112.5, slash 1350 to 1350",
        "Gram Prime, Second Heavy Attack: impact 360 to 337.5, puncture 90 to 112.5, slash 1350 to 1350",
        "Gram Prime, Slide Attack: impact 120 to 112.5, puncture 30 to 37.5, slash 450 to 450",
        "Gram Prime, Slam Attack: impact 600 to 600",
        "Gram Prime, Heavy Slam Attack: blast 900 to 900",
        "Nikana Prime, Normal Attack: impact 9.9 to 12.38, puncture 9.9 to 12.38, slash 178.2 to 179.44",
        "Nikana Prime, Heavy Attack: impact 49.5 to 61.88, puncture 49.5 to 61.88, slash 891 to 897.19",
        "Nikana Prime, Second Heavy Attack: impact 49.5 to 61.88, puncture 49.5 to 61.88, slash 891 to 897.19",
        "Nikana Prime, Slide Attack: impact 19.8 to 24.75, puncture 19.8 to 24.75, slash 356.4 to 358.88",
        "Nikana Prime, Slam Attack: impact 396 to 396",
        "Nikana Prime, Heavy Slam Attack: blast 594 to 594",
        "Orthos Prime, Normal Attack: impact 35.1 to 36.56, puncture 35.1 to 36.56, slash 163.8 to 160.88",
        "Orthos Prime, Heavy Attack: impact 210.6 to 219.38, puncture 210.6 to 219.38, slash 982.8 to 965.25",
        "Orthos Prime, Second Heavy Attack: impact 210.6 to 219.38, puncture 210.6 to 219.38, slash 982.8 to 965.25",
        "Orthos Prime, Slide Attack: impact 70.2 to 73.13, puncture 70.2 to 73.13, slash 327.6 to 321.75",
        "Orthos Prime, Slam Attack: blast 468 to 468",
        "Orthos Prime, Heavy Slam Attack: blast 702 to 702",
        "Heat Dagger, Normal Attack: impact 14 to 13, puncture 76 to 78, slash 56 to 58.5, heat 62 to 65",
        "Heat Dagger, Heavy Attack: impact 35 to 32.5, puncture 190 to 195, slash 140 to 146.25, heat 155 to 162.5",
        "Heat Dagger, Heavy Attack Second Hit: impact 35 to 32.5, puncture 190 to 195, slash 140 to 146.25, heat 155 to 162.5",
        "Heat Dagger, Second Heavy Attack: impact 35 to 32.5, puncture 190 to 195, slash 140 to 146.25, heat 155 to 162.5",
        "Heat Dagger, Second Heavy Attack Second Hit: impact 35 to 32.5, puncture 190 to 195, slash 140 to 146.25, heat 155 to 162.5",
        "Heat Dagger, Slide Attack: impact 28 to 26, puncture 152 to 156, slash 112 to 117, heat 124 to 130",
        "Heat Dagger, Slam Attack: heat 416 to 416",
        "Heat Dagger, Heavy Slam Attack: heat 624 to 624",
        "Innodem, Normal Attack: impact 36 to 33.75, puncture 144 to 146.25, slash 180 to 180",
        "Innodem, Heavy Attack: impact 90 to 84.38, puncture 360 to 365.63, slash 450 to 450",
        "Innodem, Heavy Attack Second Hit: impact 90 to 84.38, puncture 360 to 365.63, slash 450 to 450",
        "Innodem, Second Heavy Attack: impact 90 to 84.38, puncture 360 to 365.63, slash 450 to 450",
        "Innodem, Second Heavy Attack Second Hit: impact 90 to 84.38, puncture 360 to 365.63, slash 450 to 450",
        "Innodem, Slide Attack: impact 72 to 67.5, puncture 288 to 292.5, slash 360 to 360",
        "Innodem, Slam Attack: impact 720 to 720",
        "Innodem, Heavy Slam Attack: blast 1080 to 1080",
        "Glaive Prime, Normal Attack: impact 24.6 to 25.63, puncture 24.6 to 25.63, slash 114.8 to 112.75",
        "Glaive Prime, Slide Attack: impact 49.2 to 51.25, puncture 49.2 to 51.25, slash 229.6 to 225.5",
        "Glaive Prime, Throw: impact 27 to 28.13, puncture 27 to 28.13, slash 126 to 123.75",
        "Glaive Prime, Throw Bounce Explosion: blast 296 to 296",
        "Glaive Prime, Throw Recall Explosion: blast 592 to 592",
        "Glaive Prime, Charged Throw: impact 54 to 56.25, puncture 54 to 56.25, slash 252 to 247.5",
        "Glaive Prime, Charged Throw Bounce Explosion: blast 592 to 592",
        "Glaive Prime, Charged Throw Recall Explosion: blast 1184 to 1184",
        "Glaive Prime, Slam Attack: impact 328 to 328",
        "Glaive Prime, Heavy Slam Attack: blast 492 to 492",
        "Exalted Umbra Blade, Normal Attack: impact 37.5 to 39.06, puncture 37.5 to 39.06, slash 175 to 171.88",
        "Exalted Umbra Blade, Energy Wave: impact 37.5 to 39.06, puncture 37.5 to 39.06, slash 175 to 171.88",
        "Exalted Umbra Blade, Heavy Attack: impact 187.5 to 195.31, puncture 187.5 to 195.31, slash 875 to 859.38",
        "Exalted Umbra Blade, Slide Attack: impact 80.4 to 83.75, puncture 80.4 to 83.75, slash 375.2 to 368.5",
        "Exalted Umbra Blade, Slide Energy Wave: impact 80.4 to 83.75, puncture 80.4 to 83.75, slash 375.2 to 368.5",
        "Exalted Umbra Blade, Slam Attack: impact 500 to 500",
        "Exalted Umbra Blade, Heavy Slam Attack: blast 750 to 750",
      ]
    `);
  });
});

describe('Tau beside a physical mod (ABA-101)', () => {
  it('makes Bind of a Braton’s modded Impact and Sensate Rounds’ Tau, which procs Bind', () => {
    const { types, procStatuses } = compose('braton', 'normal', ['crash-course', 'sensate-rounds']);
    expect([...types.keys()]).toEqual(['puncture', 'slash', 'bind']);
    expect(types.get('bind')?.effects.map(({ source }) => source.name)).toEqual([
      'Crash Course',
      'Sensate Rounds',
    ]);
    expect(procStatuses.get('bind')).toBe('bind');
  });
});
