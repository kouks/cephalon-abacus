/**
 * What the weapon does that the metrics don't count: `incarnonCharge`, the time a form's gauge
 * fills; `incarnonSwaps`, the swaps to the form that a fight makes from the normal firing mode.
 */
export type LeftOut =
  | 'beamRamp'
  | 'spoolUp'
  | 'mergedStacks'
  | 'detonationExtras'
  | 'statusMultiplier'
  | 'incarnonCharge'
  | 'incarnonSwaps';

/** What an enemy takes off damage that the metrics don't count: attenuation per second, until ABA-138. */
export type EnemyLeftOut = 'attenuation';
