import type { ReadWord } from '@/ocr/words';

/** Words as `readWords` gives them, each "text@x,y,height", a space between. */
const wordsIn = (shot: string): readonly ReadWord[] =>
  shot
    .trim()
    .split(/\s+/u)
    .map((word) => {
      const [text = '', spot = ''] = word.split('@');
      const [x = 0, y = 0, height = 0] = spot.split(',').map(Number);
      return { text, x, y, height };
    });

/**
 * What OCR read of a player's Felarx in the arsenal (ABA-354): an unsaved riven in its fourth slot,
 * "Primed" misread, and the stats beside the mods.
 */
export const FELARX_SHOT = wordsIn(`
  FELARX@148,70,75 CAPACITY@946,504,31 OlEqs@3816,516,55 AUTO@901,593,24 Fire@888,632,23
  Rate@957,632,23 UNIQUE@1908,616,35 TRAIT@2062,616,35 Multishot@930,672,25 INCARNON@1938,664,33
  Magazine@932,716,31 FORM@1887,718,32 lava.@3644,730,13 Reload@910,751,26 eee@1966,770,9
  Accuracy@928,795,30 Very@1490,795,30 Low@1562,792,30 Primary@3631,773,52 Deadhead@3774,769,52
  SORCEORCRCS@3710,814,25 Trigger@912,835,30 AUTO@1550,832,23 Falloff@907,870,25
  Frigid@1904,874,42 Blast@2002,868,42 Caustic@2326,870,31 Ruinate@2460,870,31
  Galvanized@2798,868,33 Hell@2930,868,33 Felarx@3164,860,62 Parci@3267,860,62
  visican@3381,860,62 LIS@3715,878,24 DAMAGE@926,951,26 PROJECTILE@1115,951,26 Naz@1836,932,67
  Naz@2251,929,79 wmsad@2466,933,79 yibec@3270,969,2 Galvanized@3720,970,33 Critical@912,990,25
  Chance@1026,990,25 oom@1975,1012,10 Acceleration@3718,1011,34 Critical@912,1030,32
  Damage@1034,1034,32 Status@908,1070,32 Projectile@1056,1073,32 ozeze23@2395,1014,62
  Electricity@974,1112,34 Overkill@1950,1112,33 rimed@2284,1112,42 Charged@2410,1117,42
  Shell:@2542,1112,42 Primed@3167,1112,33 Ammo@3289,1114,33 Stock}!@3414,1112,33
  Impact@952,1153,33 Galvanized@2781,1112,105 Savvy@2931,1118,105 TIN@2772,1174,13
  Slash@942,1188,27 Puncture@968,1229,26 Viral@933,1268,32 Corrosive@970,1308,34
  Total@896,1348,25 ALL@2394,1381,30
`);

/**
 * The same of a Praedos: its stance and exilus in a row over the mods, the exilus's name half lost to
 * its art, and an unsaved riven in its last slot, its name wrapped at the hyphen.
 */
export const PRAEDOS_SHOT = wordsIn(`
  PRAEDOS@154,83,76 End@2424,517,14 CAPACITY@946,524,32 Kid@2424,539,38 PRIMARY@932,614,24
  Attack@906,654,32 Speed@1010,657,32 UNIQUE@1924,638,35 TRAIT@2080,638,35 meee@2416,670,11
  INCARNON@1955,686,34 COMBOS@3420,699,22 Range@906,698,31 Slam@896,734,26 Attack@990,734,26
  Gio=1@2566,699,61 FORM@1903,742,33 Slide@895,774,25 Attack@988,774,25 Sovereign@2346,774,43
  Outcast@2506,772,43 Truti¥s@2810,774,61 Bie.@2934,745,98 Melee@3699,798,27 Careen@3808,800,27
  Combo@912,816,25 Duration@1038,816,25 esd@2556,838,84 ail@2778,832,84 Yad@2990,832,84
  SACRA@3756,838,26 Follow@908,856,32 Through@1027,859,32 ees@2864,917,10 eee@3321,918,11
  DAMAGE@926,937,24 Critical@910,977,26 Chance@1028,977,26 malgam@1924,1002,42 Organ@2052,1003,42
  Status@907,1059,24 Critical@910,1018,32 Damage@1034,1022,32 Shatter@1964,1047,48
  Primed@2374,1019,117 Fury@2482,1024,117 Quickening@2866,1022,43 Magnetic@3270,1024,41
  Rush@3398,1018,41 Magnetic@970,1102,35 Impact@952,1143,34 imi@3186,1166,51 Slash@941,1179,27
  Puncture@968,1220,27 EYEE@1963,1180,98 Total@895,1260,25 Gladiator@2376,1266,33
  Vice@2498,1268,33 Gladiator@2820,1266,33 Rush@2948,1266,33 Praedds@3272,1228,53
  cri@3394,1242,24 Gladiator@1915,1266,41 Might@2048,1270,41 plagadra@3316,1284,43
  HEAVY@912,1341,24 ATTACK@1033,1341,24 REX@2864,1353,8 BREEN@2830,1332,80 nia@3308,1349,18
  Damage@920,1386,31 ALL@2418,1416,30 pom@896,1458,11 EEE@2383,1462,13 bod@2636,1463,10
  eae@2708,1464,10
`);
