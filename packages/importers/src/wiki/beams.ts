/**
 * Where a beam's ramp starts, from its weapon's page, where it isn't at the Continuous Weapon page's
 * 20% "for most weapons" (BIBLE §4). The Convectrix's alt fire has its own, in an override.
 */
const RAMP_STARTS: Readonly<Record<string, number>> = {
  Amprex: 0.3, // T-59
  Atomos: 0.35,
  Convectrix: 0.6,
  Cycron: 0.3,
  Embolist: 0.45,
  'Flux Rifle': 0.25,
  Gammacor: 0.25,
  'Glaxion Vandal': 0.3,
  Ignis: 0.35,
  'Ignis Wraith': 0.35,
  'Kuva Nukor': 0.3, // T-59
  Nukor: 0.3,
  Phage: 0.7,
  Phantasma: 0.15,
  'Phantasma Prime': 0.15,
  Quanta: 0.3,
  'Quanta Vandal': 0.3,
  Spectra: 0.25,
  'Spectra Vandal': 0.25,
  'Synoid Gammacor': 0.3,
  'Tenet Cycron': 0.3,
  'Tenet Quanta': 0.3,
};

/**
 * Beams whose multishot mods scale one beam less: "Instead of scaling off of an innate value of 7.0,
 * they scale off of a value of 6.0" (the Phage's page, T-138), "shared with the Phantasma".
 */
const ONE_UNMULTIPLIED: readonly string[] = ['Phage', 'Phantasma', 'Phantasma Prime'];

type Attack = {
  readonly trigger: string | undefined;
  readonly shotType: string | undefined;
  readonly flags: readonly string[];
};

/**
 * A gun's attack, as a beam where the wiki has it hitscan with the Held trigger (its Continuous
 * Weapon page): it ramps up over 0.6 s, holds for 0.8 s and decays over 2 s, and its multishot
 * merges into one hit (the Multishot page, T-60). A held projectile isn't one: the Lizzie's waves.
 */
export const asBeam = <Mapped extends Attack>(attack: Mapped, weapon: string) => {
  if (attack.trigger !== 'held' || attack.shotType !== 'hitscan') return attack;
  const rampStartPct = RAMP_STARTS[weapon] ?? 0.2;
  return {
    ...attack,
    shotType: 'continuous',
    beam: {
      rampStartPct,
      rampTime: 0.6,
      decayDelay: 0.8,
      decayTime: 2,
      ...(ONE_UNMULTIPLIED.includes(weapon) && { unmultiplied: 1 }),
    },
    flags: [...attack.flags, 'mergeMultishotHits'],
  };
};
