import type { ComboInput } from '@abacus/data/schema/stance';

type Fields = Readonly<Record<string, unknown>>;

/** A shot a weapon's attacks send, by the wiki's name for it, with the explosion it sets off. */
export type Sent = {
  readonly name: string;
  /** The attacks that send it, by id. Heavy attacks' is × the combo as they are. */
  readonly by: readonly string[];
  /** What it leaves on the ground it goes over, by the wiki's name: its page's, in the overrides. */
  readonly leaves?: string;
  /** Nothing swings beside it: it takes the attack's place. */
  readonly alone?: true;
  /** What it forces, where the data doesn't say. */
  readonly forcedProcs?: readonly Fields[];
  /** Its Incarnon form alone sends it, this many at once (ABA-482). */
  readonly inForm?: number;
  /** A stance's combos whose every swing sends it too. */
  readonly combos?: readonly ComboInput[];
};

const IMPACT = { status: 'knockback', count: 1 };

/**
 * The shots by the family of the weapon that sends them, each as its page says it. Which of the
 * Tenets' and Caustacyst's heavy attacks send theirs, whether one swings too and what it forces are
 * the stance module's, whose entries of these weapons have both hits (ABA-479).
 */
export const SENT: Readonly<Record<string, Sent>> = {
  'tenet-agendus': {
    name: 'Energy Disk',
    by: ['heavy'],
    alone: true,
    forcedProcs: [{ ...IMPACT, within: 20 }],
  },
  'tenet-grigori': { name: 'Energy Disk', by: ['second-heavy'], forcedProcs: [IMPACT] },
  caustacyst: {
    name: 'Corrosive Wave',
    by: ['heavy', 'second-heavy'],
    leaves: 'Corrosive Pool',
    forcedProcs: [IMPACT],
  },
  // Its aerial attacks send one at 2x too, which no fight makes (Pavel, ABA-482).
  'ack-brunt': { name: 'Spectral Axe', by: ['slide'], inForm: 1 },
  'ceramic-dagger': { name: 'Spectral Dagger', by: ['heavy', 'second-heavy'], inForm: 2 },
  hate: { name: 'Spectral Blade', by: ['normal'], inForm: 1, combos: ['neutral', 'forward'] },
};
