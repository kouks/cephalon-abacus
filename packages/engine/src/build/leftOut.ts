/** What the weapon does that the metrics don't count: `incarnonCharge`, the time a form's gauge fills. */
export type LeftOut =
  | 'beamRamp'
  | 'spoolUp'
  | 'mergedStacks'
  | 'detonationExtras'
  | 'statusMultiplier'
  | 'incarnonCharge';

/** What an enemy takes off damage that the metrics don't count: attenuation per second, until ABA-138. */
export type EnemyLeftOut = 'attenuation';
