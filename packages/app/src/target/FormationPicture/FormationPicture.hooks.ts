import { placesIn } from '@/engine/groups';

import type { FormationPictureProps } from './FormationPicture';

/** The metres a picture spans, the same in every one: the longest, a single file, just fits. */
const WIDTH = 21;
const HEIGHT = 15;

const middleOf = (values: readonly number[]) => (Math.min(...values) + Math.max(...values)) / 2;

/** Each enemy as a dot, what is far from the player to the right, the group in the middle. */
export const useFormationPicture = ({ formation, library }: FormationPictureProps) => {
  const dots = placesIn(formation, library).map(({ x, y }) => ({ cx: y, cy: x }));
  const left = middleOf(dots.map(({ cx }) => cx)) - WIDTH / 2;
  const top = middleOf(dots.map(({ cy }) => cy)) - HEIGHT / 2;
  return { dots, viewBox: [left, top, WIDTH, HEIGHT].join(' ') };
};
