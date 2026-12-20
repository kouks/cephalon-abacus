import type { ReadWord } from '@/ocr/words';

/**
 * A name's words as `readWords` gives them, apart at a hyphen: centred on x, lines 20 px high, " / "
 * where it wraps.
 */
export const cardWords = (name: string, x: number, y: number): readonly ReadWord[] =>
  name.split(' / ').flatMap((line, row) => {
    const words = line.split(/[ -]/u);
    return words.map((text, at) => ({
      text,
      x: x + (at - (words.length - 1) / 2) * 80,
      y: y + row * 24,
      height: 20,
    }));
  });

/**
 * A Sicarus's mods in the arsenal, as a player's screenshot lays them out: two rows of four, the
 * arcane's name top right and the exilus under it; a riven's name, a letter misread, and noise.
 */
export const SICARUS_ARSENAL: readonly ReadWord[] = [
  ...cardWords('Cascadia Flare', 1118, 100),
  ...cardWords('Sicarus Cori-acriata', 150, 150),
  ...cardWords('Galvanized Diffusion', 385, 150),
  ...cardWords('Primed Target / Cracker', 628, 140),
  ...cardWords('Lethal Torrent', 865, 150),
  ...cardWords('Primed Steady Hand', 1125, 205),
  ...cardWords('Creeping Bullseye', 148, 290),
  ...cardWords('Accelerated Isotope', 385, 290),
  ...cardWords('Primed Heated / Charge', 628, 280),
  ...cardWords('Magnetic Might', 865, 290),
  ...cardWords('— ee | 2 POOO®', 600, 40),
];
