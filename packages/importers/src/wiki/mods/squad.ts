import type { Stat } from './vocabulary';

/**
 * `Squad receives +N% <stat>`: an aura's, for the weapons its words name, which its pages say add to
 * their base damage mods (Rifle Amp: Base Damage × (1 + Serration + Heavy Caliber + Rifle Amp); BIBLE
 * §5, ABA-239). A stat it lacks is one of `PERCENT_STATS`, for every weapon.
 */
export const SQUAD_STATS: Readonly<Record<string, Stat>> = {
  // Its page: bows, sniper rifles and launchers too, but no shotgun.
  'Rifle Damage': {
    bucket: 'damage.base',
    filter: { attackTags: ['primary'], exceptTags: ['shotgun'] },
  },
  'Shotgun Damage': { bucket: 'damage.base', filter: { attackTags: ['shotgun'] } },
  // Its page: not bows or launchers, though they use sniper ammo.
  'Sniper Rifle Damage': { bucket: 'damage.base', filter: { attackTags: ['sniper'] } },
  'Pistol Damage': { bucket: 'damage.base', filter: { attackTags: ['secondary'] } },
  'Melee Damage': { bucket: 'damage.base', filter: { attackTags: ['melee'] } },
  // Holster Amp's: guns alone, not melee or exalted melee (its page), but for the shots a melee weapon
  // sends that take universal bonuses (the Tenet Grigori's page, ABA-479).
  'Weapon Damage': {
    bucket: 'damage.base',
    filter: { attackTags: ['primary', 'secondary', 'universalDamage'] },
  },
};
