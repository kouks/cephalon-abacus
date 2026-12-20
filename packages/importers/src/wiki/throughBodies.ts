import type { Override } from './overrides';

/**
 * The attacks the wiki's Punch Through page lists under Infinite Body Punch Through, by weapon, and
 * as each weapon's own page names the mode (BIBLE §18, ABA-596). The library has no attack for the
 * rest: the Grimoire's and Noctua's alt-fires. The Tenet Grigori's disk and the Caustacyst's wave are
 * their own pages', and its pools lie under whoever stands on them (ABA-466).
 */
const LISTED: Readonly<Record<string, readonly string[]>> = {
  alternox: ['normal'],
  'alternox-prime': ['normal'],
  'arca-plasmor': ['normal'],
  'tenet-arca-plasmor': ['normal'],
  cinta: ['perfect-shot'],
  'coda-bassocyst': ['normal'],
  dread: ['incarnon-form-charged-shot'],
  exergis: ['normal'],
  felarx: ['normal', 'incarnon-form'],
  fulmin: ['semi-auto-mode'], // "3 meter punch through against bodies", its own page says
  'fulmin-prime': ['semi-auto-mode'],
  ignis: ['normal'],
  'ignis-wraith': ['normal'],
  lanka: ['partially-charged-shot', 'charged-shot'],
  nataruk: ['charged-shot', 'perfect-shot'],
  nunchasa: ['alt-fire'],
  paris: ['incarnon-form-charged-shot'],
  'mk1-paris': ['incarnon-form-charged-shot'],
  'paris-prime': ['incarnon-form-charged-shot'],
  phantasma: ['beam'],
  'phantasma-prime': ['beam'],
  'purgator-1': ['normal'],
  quellor: ['alt-fire'],
  steflos: ['normal'],
  'steflos-prime': ['normal'],
  athodai: ['alt-fire'],
  'athodai-prime': ['alt-fire'],
  ballistica: ['incarnon-form'],
  'ballistica-prime': ['incarnon-form'],
  'rakta-ballistica': ['incarnon-form'],
  cyanex: ['burst-mode'],
  lex: ['incarnon-form'],
  'lex-prime': ['incarnon-form'],
  cerata: ['charged-throw'],
  corufell: ['heavy'],
  'corufell-prime': ['heavy'],
  destreza: ['spectral-rapiers'],
  'destreza-prime': ['spectral-rapiers'],
  falcor: ['charged-throw'],
  glaive: ['charged-throw'],
  'glaive-prime': ['charged-throw'],
  halikar: ['charged-throw'],
  'halikar-wraith': ['charged-throw'],
  kestrel: ['charged-throw'],
  'kestrel-prime': ['charged-throw'],
  nepheri: ['fireballs'],
  caustacyst: ['corrosive-wave', 'corrosive-pool'],
  'coda-caustacyst': ['corrosive-wave', 'corrosive-pool'],
  'tenet-agendus': ['heavy'],
  'tenet-grigori': ['energy-disk'],
  stropha: ['heavy', 'heavy-second-hit', 'second-heavy', 'ranged-attack'],
  syam: ['heavy', 'second-heavy'],
  verdilac: ['energy-wave'],
};

/** The list as overrides, so an attack it names that the weapon lost is noted as any other's is. */
export const THROUGH_BODIES: readonly Override[] = Object.entries(LISTED).map(([weapon, ids]) => ({
  weapon,
  reason: 'On the Punch Through page’s list of Infinite Body Punch Through.',
  attacks: Object.fromEntries(ids.map((id) => [id, { throughBodies: 'all' }])),
}));
