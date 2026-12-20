import { expect, it } from 'vitest';

import { moduleOf, weaponOf } from '@/testing/library';
import { felarxRiven } from '@/testing/riven';

import { EMPTY_DRAFT, rivenOfDraft } from './rivenDraft';
import { fits, takesRivens } from './fits';

it('fits a riven to its own weapon, and no other of its class', () => {
  expect(fits(felarxRiven, weaponOf('felarx'))).toBe(true);
  expect(fits(felarxRiven, weaponOf('hek'))).toBe(false);
});

it('fits a riven made for a weapon to its variants, which share its family', () => {
  const draft = { ...EMPTY_DRAFT, positives: [{ stat: 'critChance' as const, value: 1 }] };
  const made = rivenOfDraft(draft, weaponOf('kohm'), { stats: new Map(), name: 'Critatis' });
  if (!made.ok) throw new Error(made.problems.join('\n'));
  expect(made.module.compat.families).toEqual(['kohm']);
  expect(fits(made.module, weaponOf('kuva-kohm'))).toBe(true);
  expect(fits(made.module, weaponOf('felarx'))).toBe(false);
});

it('fits no riven to an exalted weapon or Garuda Talons, which the game has none for (ABA-632)', () => {
  const draft = { ...EMPTY_DRAFT, positives: [{ stat: 'critChance' as const, value: 1 }] };
  for (const id of ['whipclaw-prime', 'exalted-blade', 'dex-pixia', 'garuda-prime-talons']) {
    const made = rivenOfDraft(draft, weaponOf(id), { stats: new Map(), name: 'Critatis' });
    if (!made.ok) throw new Error(made.problems.join('\n'));
    expect(fits(made.module, weaponOf(id)), id).toBe(false);
  }
  // Talons, the thrown secondary, are another weapon.
  expect(['felarx', 'talons', 'skana'].map((id) => takesRivens(weaponOf(id)))).not.toContain(false);
});

it('fits a Cannonade to a weapon whose every firing mode is semi-auto, its Incarnon form’s too (ABA-503)', () => {
  const cannonade = moduleOf('semi-rifle-cannonade');
  expect(fits(cannonade, weaponOf('latron'))).toBe(true);
  expect(fits(cannonade, weaponOf('nagantaka'))).toBe(false);
  expect(fits(cannonade, weaponOf('torid'))).toBe(false);
  expect(fits(moduleOf('semi-pistol-cannonade'), weaponOf('efv-8-mars'))).toBe(false);
});

it('fits Synth Charge to a base magazine of 6 or more, and no smaller but the Kulstar’s 3 (its page, ABA-513, ABA-542)', () => {
  const charge = moduleOf('synth-charge');
  expect(fits(charge, weaponOf('lex'))).toBe(true);
  expect(fits(charge, weaponOf('laetum'))).toBe(true);
  expect(fits(charge, weaponOf('detron'))).toBe(false);
  expect(fits(charge, weaponOf('epitaph'))).toBe(false);
  expect(fits(charge, weaponOf('kulstar'))).toBe(true);
});

it('fits an augment to the variants its page names: Scattered Justice to the Hek and Kuva Hek (ABA-522)', () => {
  const justice = moduleOf('scattered-justice');
  expect(fits(justice, weaponOf('hek'))).toBe(true);
  expect(fits(justice, weaponOf('kuva-hek'))).toBe(true);
  expect(fits(justice, weaponOf('vaykor-hek'))).toBe(false);
  expect(fits(justice, weaponOf('sobek'))).toBe(false);
});

it('fits an augment to its whole family, or to the one variant its type names (ABA-522)', () => {
  const purity = moduleOf('bright-purity');
  for (const id of ['skana', 'skana-prime', 'prisma-skana']) {
    expect(fits(purity, weaponOf(id))).toBe(true);
  }
  expect(fits(purity, weaponOf('dual-skana'))).toBe(false);
  expect(fits(moduleOf('gilded-truth'), weaponOf('burston-prime'))).toBe(true);
  expect(fits(moduleOf('gilded-truth'), weaponOf('burston'))).toBe(false);
});

it.each([
  { id: 'entropy-flight', family: ['kestrel', 'kestrel-prime'] },
  { id: 'stockpiled-blight', family: ['kunai', 'mk1-kunai'] },
  { id: 'pain-points', family: ['athodai', 'athodai-prime'] },
])('fits $id to its whole family, though its page names the one weapon (ABA-540)', (each) => {
  for (const id of each.family) expect(fits(moduleOf(each.id), weaponOf(id))).toBe(true);
});

it('fits Split Flights to the bows but those its page rules out, and no crossbow (ABA-524)', () => {
  const flights = moduleOf('split-flights');
  for (const id of ['paris', 'cernos-prime', 'daikyu']) {
    expect(fits(flights, weaponOf(id))).toBe(true);
  }
  for (const id of ['lenz', 'kuva-bramma', 'nataruk', 'attica', 'zhuge-prime']) {
    expect(fits(flights, weaponOf(id))).toBe(false);
  }
});

it('fits Thunderbolt to the bows and crossbows but the Lenz and the Zhuge Prime (ABA-527)', () => {
  const bolt = moduleOf('thunderbolt');
  for (const id of ['paris', 'attica', 'zhuge']) {
    expect(fits(bolt, weaponOf(id))).toBe(true);
  }
  for (const id of ['lenz', 'prisma-lenz', 'zhuge-prime']) {
    expect(fits(bolt, weaponOf(id))).toBe(false);
  }
});

it.each([
  { id: 'airburst-rounds', fits: ['lex', 'glory', 'noctua'], not: ['regulators', 'dex-pixia'] },
  {
    id: 'concealed-explosives',
    fits: ['despair', 'fusilai', 'hikou-prime', 'mk1-kunai', 'spira-prime'],
    not: ['castanas', 'pox', 'staticor', 'talons', 'aegrit', 'cantare', 'lex'],
  },
  { id: 'razorwing-blitz', fits: ['dex-pixia-prime', 'diwata'], not: ['lex', 'gram-prime'] },
  { id: 'blending-talons', fits: ['garuda-talons', 'garuda-prime-talons'], not: ['gram-prime'] },
  {
    id: 'chromatic-blade-heat',
    fits: ['exalted-blade', 'exalted-umbra-blade'],
    not: ['desert-wind'],
  },
  { id: 'reactive-storm', fits: ['desert-wind'], not: ['exalted-blade'] },
  { id: 'blazing-glory-rapid', fits: ['glory'], not: ['lex'] },
  {
    id: 'archon-continuity',
    fits: ['artemis-bow', 'regulators', 'exalted-blade'],
    not: ['lex', 'gram-prime', 'landslide-fists', 'landslide-fists-prime'],
  },
])('fits $id to the weapons its page names (ABA-530)', ({ id, fits: named, not }) => {
  const buff = moduleOf(id);
  for (const weaponId of named) expect(fits(buff, weaponOf(weaponId))).toBe(true);
  for (const weaponId of not) expect(fits(buff, weaponOf(weaponId))).toBe(false);
});

it('fits a universal gun bonus to a melee weapon that sends a shot it reaches, and no other (ABA-479)', () => {
  for (const id of ['arcane-arachne', 'vigorous-swap']) {
    expect(fits(moduleOf(id), weaponOf('tenet-grigori'))).toBe(true);
    expect(fits(moduleOf(id), weaponOf('skana'))).toBe(false);
  }
  expect(fits(moduleOf('serration'), weaponOf('tenet-grigori'))).toBe(false);
});
