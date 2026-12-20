type Material = {
  readonly body: readonly [string, string];
  readonly edge: string;
  readonly ink: readonly [string, string, string];
  readonly texture?: string;
};

const rarity = ({ body, edge, ink, texture = 'none' }: Material) => ({
  from: body[0],
  to: body[1],
  edge,
  ink: ink[0],
  sub: ink[1],
  accent: ink[2],
  texture,
});

/** `gain` and `loss` ink a drain its slot halved or raised: the danger colour, as light or dark as its chip needs. */
const DARK_CARD = {
  chip: 'rgba(0,0,0,0.32)',
  rule: 'rgba(255,255,255,0.12)',
  gain: '#B8ECF8',
  loss: '#FF9C96',
};
const LIGHT_CARD = {
  chip: 'rgba(255,255,255,0.45)',
  rule: 'rgba(0,0,0,0.18)',
  gain: '#05202A',
  loss: '#8B1A1A',
};

const STRIPES =
  'repeating-linear-gradient(90deg,rgba(255,255,255,0.05) 0 1px,rgba(255,255,255,0) 1px 3px)';
const SHEEN = 'radial-gradient(90% 70% at 20% 15%,rgba(255,255,255,0.10),rgba(255,255,255,0) 60%)';
const PLATES =
  'repeating-linear-gradient(118deg,rgba(255,255,255,0.05) 0 6px,rgba(255,255,255,0) 6px 11px,rgba(0,0,0,0.06) 11px 15px)';
const HATCH =
  'repeating-linear-gradient(135deg,rgba(255,255,255,0.035) 0 2px,rgba(255,255,255,0) 2px 9px)';

/** `onPanel` inks an arcane's mark, amount and pips, on the app's own panel: its card's accent. */
const dark = (material: Material) => ({
  ...rarity(material),
  ...DARK_CARD,
  onPanel: material.ink[2],
});

/**
 * Mod cards by rarity. Common to Legendary and Riven follow the game; Galvanized, Archon, Requiem,
 * Amalgam, Peculiar and Umbral are the reference's guesses, to check in the game.
 */
export const rarities = {
  common: dark({
    body: ['#6E5240', '#4A3529'],
    edge: '#8A6A55',
    ink: ['#F5ECE4', '#DFCFC2', '#E0BC9C'],
  }),
  uncommon: dark({
    body: ['#5E656B', '#3C4146'],
    edge: '#7E868D',
    ink: ['#F2F4F6', '#E4E7EA', '#D6DCE1'],
  }),
  rare: dark({
    body: ['#706036', '#4A3E22'],
    edge: '#937F4C',
    ink: ['#F7F0DE', '#E8DDC2', '#E8CF8C'],
  }),
  legendary: {
    ...rarity({
      body: ['#B6BBC1', '#858B92'],
      edge: '#D3D7DB',
      ink: ['#121417', '#1C1F22', '#121417'],
      texture: STRIPES,
    }),
    ...LIGHT_CARD,
    onPanel: '#EEF0F2',
  },
  peculiar: dark({
    body: ['#4B4752', '#2B2830'],
    edge: '#6A6572',
    ink: ['#F0ECF4', '#CFC8D6', '#D9D2E0'],
    texture: SHEEN,
  }),
  amalgam: dark({
    body: ['#6B3B31', '#43241E'],
    edge: '#5F8F8B',
    ink: ['#F7E9E4', '#E6CFC8', '#8FC7C1'],
  }),
  galvanized: dark({
    body: ['#56636A', '#3C474C'],
    edge: '#76858C',
    ink: ['#EFF4F6', '#DCE4E8', '#CDDAE0'],
    texture: PLATES,
  }),
  riven: dark({
    body: ['#544879', '#33294F'],
    edge: '#7A6BB0',
    ink: ['#F1ECFF', '#D5CCF2', '#BBA9FF'],
    texture: HATCH,
  }),
  umbral: dark({
    body: ['#24262B', '#0D0E10'],
    edge: '#C9CED4',
    ink: ['#F4F5F7', '#BFC4CA', '#E6E9EE'],
  }),
  archon: dark({
    body: ['#2A201A', '#130E0B'],
    edge: '#B97D3A',
    ink: ['#FBEEDD', '#D9C3A8', '#E3A452'],
  }),
  requiem: dark({
    body: ['#5C2228', '#341216'],
    edge: '#93404A',
    ink: ['#FAE7E9', '#E9C9CD', '#EE9AA3'],
  }),
};
