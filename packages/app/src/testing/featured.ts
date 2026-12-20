import type { FeaturedBuild } from '@/landing/featuredBuilds';

const TARGET = 'Grineer Heavy Gunner · level 200 · Steel Path';

/** Three featured builds, made up, for stories and tests, the last against a group: fought by no one. */
export const FEATURED: readonly FeaturedBuild[] = [
  {
    name: 'Felarx',
    label: 'Viral crit',
    target: TARGET,
    dps: '6,204,115',
    timeToKill: '0.87 s',
    mods: [
      { name: 'Felarx Critatis', material: 'riven' },
      { name: 'Galvanized Hell', material: 'galvanized' },
      { name: 'Primed Point Blank', material: 'legendary' },
      { name: 'Primed Ravage', material: 'legendary' },
      { name: 'Critical Deceleration', material: 'rare' },
      { name: 'Blaze', material: 'rare' },
      { name: 'Toxic Barrage', material: 'rare' },
      { name: 'Chilling Grasp', material: 'uncommon' },
    ],
    hash: '#felarx',
  },
  {
    name: 'Torid',
    target: TARGET,
    dps: '4,812,340',
    timeToKill: '1.42 s',
    mods: [
      { name: 'Galvanized Chamber', material: 'galvanized' },
      { name: 'Vital Sense', material: 'rare' },
      { name: 'Primed Cryo Rounds', material: 'legendary' },
      null,
      { name: 'Infected Clip', material: 'uncommon' },
      null,
      null,
      null,
    ],
    hash: '#torid',
  },
  {
    name: 'Kuva Nukor',
    label: 'Status',
    target: '18 enemies · Packs · level 200 · Steel Path',
    group: {
      formation: 'packs',
      makeUp: [
        { role: 'eximus', words: '2 Eximus' },
        { role: 'heavy', words: '5 heavy' },
        { role: 'fodder', words: '11 others' },
      ],
    },
    dps: '2,138,906',
    timeToKill: '12.4 s',
    mods: [
      { name: 'Primed Pistol Gambit', material: 'legendary' },
      { name: 'Primed Target Cracker', material: 'legendary' },
      { name: 'Galvanized Diffusion', material: 'galvanized' },
      { name: 'Galvanized Shot', material: 'galvanized' },
      { name: 'Hornet Strike', material: 'uncommon' },
      { name: 'Primed Heated Charge', material: 'legendary' },
      { name: 'Pistol Pestilence', material: 'rare' },
      { name: 'Scorch', material: 'rare' },
    ],
    hash: '#kuva-nukor',
  },
];
