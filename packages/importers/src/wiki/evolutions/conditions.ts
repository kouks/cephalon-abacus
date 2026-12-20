/**
 * When an evolution's line applies (ABA-484): on a trigger, with what has to hold as well, or past
 * a line in one of the player's stats ("With Armor Over 450"). None of them: always.
 */
export type When = {
  readonly trigger?: string;
  readonly requires?: readonly string[];
  readonly over?: { readonly variable: 'armor' | 'maxEnergy'; readonly past: number };
};

const on = (trigger: string, ...requires: string[]): When => ({
  trigger,
  ...(requires.length === 0 ? {} : { requires }),
});

/**
 * The words before a line's colon, in lower case, and when they say it applies. A burst's or a
 * firing's are a hit's, as each shot of a fight hits; "On Full Burst Hit" is one stack that a reload
 * resets (its line says so).
 */
export const CONDITIONS: Readonly<Record<string, When>> = {
  'with melee weapon equipped': {},
  'with armor over 450': { over: { variable: 'armor', past: 450 } },
  'with energy max over 700': { over: { variable: 'maxEnergy', past: 700 } },
  'with energy max above 700': { over: { variable: 'maxEnergy', past: 700 } },
  'on reload from empty': on('onReloadFromEmpty'),
  'on reload from empty magazine': on('onReloadFromEmpty'),
  'on headshot': on('onHeadshot'),
  'on burst headshots': on('onHeadshot'),
  'on 2 headshots within 2 seconds': on('onHeadshot'),
  'on headshot kill': on('onWeakPointKill'),
  'on consecutive weakpoint hits': on('onWeakPointHit'),
  'on kill': on('onKill'),
  'on primary kill': on('onPrimaryKill'),
  'on finisher': on('onFinisher'),
  'on finisher kill': on('onFinisherKill'),
  'on heavy attack kill': on('onHeavyAttackKill'),
  'on slide kill': on('onSlideKill'),
  'on airborne melee kill': on('onMeleeKill', 'whileAirborne'),
  'on killing enemy with 3+ cold stacks': on('onColdKill'),
  'on striking target with final move of neutral combo': on('onComboFinalHit'),
  'on hit': on('onHit'),
  'on fire': on('onHit'),
  'on firing': on('onHit'),
  'on full burst hit': on('onHit'),
  'on hitting a target affected by an electricity status': on('onElectrifiedHit'),
  'on hitting enemies affected by electricity status': on('onHit', 'whileEnemyElectrified'),
  'on critical hit': on('onCrit'),
  'on hit that is neither critical nor applies a status effect': on('onPlainHit'),
  'on status effect': on('onStatus'),
  'on weapon status effect': on('onStatus'),
  'on puncture status effect': on('onStatus:puncture'),
  'enemies suffering from fewer than 3 status effects will receive': on('whileFewStatuses'),
  'on punch through hit': on('onPunchThroughHit'),
  'on punch through 3 enemies': on('onPunchThroughHit'),
  'on shield break': on('onShieldBreak'),
  'on shield/overguard break': on('onShieldBreak'),
  'with overshields': on('whileOvershields'),
  'on ability cast': on('onAbilityCast'),
  'on 50 energy spent': on('onAbilityCast'),
  'with channeled ability active': on('whileChanneling'),
  'on equip': on('onWeaponSwap'),
  'on equip from primary': on('onWeaponSwap'),
  'on first attack with primary equipped': on('onWeaponSwap'),
  'with no primary equipped': on('whileNoPrimary'),
  'with sprint speed 1.2 or higher': on('whileSprintFast'),
  'with critical chance below 40%': on('whileLowCritChance'),
  'with critical chance below 50%': on('whileLowCritChance'),
  'with dread and hate equipped': on('whileStalkerSet'),
  'with hate and despair equipped': on('whileStalkerSet'),
  'with dread and despair equipped': on('whileStalkerSet'),
};

/** Why a sentence with no rule is left out, by its words: the first that it says. */
export const REASONS: readonly (readonly [RegExp, string])[] = [
  [/instantly reload/i, 'reloads the guns, which waits for a fight with more than one weapon'],
  [/ammo restored|replenish/i, 'fills the ammo pool, which a fight never runs out of'],
  [
    /movement speed|mid-air jumps|accuracy|recoil|health per second|heal regen|overshield|parkour|stun|parry|blocking|follow through/i,
    'no effect on damage',
  ],
];
