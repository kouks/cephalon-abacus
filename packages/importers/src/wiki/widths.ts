import type { Override } from './overrides';

type Widths = Readonly<Record<string, Readonly<Record<string, number>>>>;

/** Metres across each attack's shot, as its weapon's own page gives it (BIBLE §18, ABA-597). */
const MEASURED: Widths = {
  'arca-plasmor': { normal: 3 },
  'tenet-arca-plasmor': { normal: 4.4 },
  fulmin: { 'semi-auto-mode': 1 },
  'fulmin-prime': { 'semi-auto-mode': 1 },
  ignis: { normal: 0.15 },
  'ignis-wraith': { normal: 0.15 },
  miter: { 'uncharged-shot': 0.4, 'charged-shot': 0.4 }, // "0.2m radius"
  nunchasa: { 'alt-fire': 2 },
  steflos: { normal: 2 },
  'steflos-prime': { normal: 2 },
  athodai: { 'alt-fire': 2 },
  'athodai-prime': { 'alt-fire': 2 },
  'exalted-umbra-blade': { wave: 3, 'slide-wave': 3, heavy: 10 }, // the Exalted Blade page's
  syam: { heavy: 8 }, // its second heavy is a vertical wave
  verdilac: { 'energy-wave': 2 },
  caustacyst: { 'corrosive-wave': 3, 'corrosive-pool': 2 },
  'coda-caustacyst': { 'corrosive-wave': 3, 'corrosive-pool': 2 },
  'tenet-agendus': { heavy: 2.7 },
};

/** Metres for a shot its page calls wide or large and gives no number: the middle of those above. */
const ESTIMATE = 2;

const WIDE: Readonly<Record<string, readonly string[]>> = {
  alternox: ['normal'],
  'alternox-prime': ['normal'],
  cinta: ['perfect-shot'],
  'coda-bassocyst': ['normal'],
  dread: ['incarnon-form-charged-shot'],
  nataruk: ['charged-shot', 'perfect-shot'],
  paris: ['incarnon-form-charged-shot'],
  'mk1-paris': ['incarnon-form-charged-shot'],
  'paris-prime': ['incarnon-form-charged-shot'],
  lex: ['incarnon-form'],
  'lex-prime': ['incarnon-form'],
  corufell: ['heavy'],
  'corufell-prime': ['heavy'],
  stropha: ['heavy', 'heavy-second-hit', 'second-heavy', 'ranged-attack'],
};

const measured = Object.entries(MEASURED).map(([weapon, widths]) => ({
  weapon,
  reason: 'How wide its own page says its shot is.',
  attacks: Object.fromEntries(Object.entries(widths).map(([id, width]) => [id, { width }])),
}));

const estimated = Object.entries(WIDE).map(([weapon, ids]) => ({
  weapon,
  reason: 'Its own page calls its shot wide and gives no number: 2 m is an estimate.',
  attacks: Object.fromEntries(ids.map((id) => [id, { width: ESTIMATE }])),
}));

/** The widths as overrides, so an attack they name that the weapon lost is noted as any other's is. */
export const WIDTHS: readonly Override[] = [...measured, ...estimated];
