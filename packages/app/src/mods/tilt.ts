/** How far a card leans toward the pointer at its edge, in degrees (the reference's ModCardA3). */
export const TILT = 8;

type Box = {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
};

const share = (at: number, start: number, size: number) =>
  Math.min(1, Math.max(0, (at - start) / size));

/**
 * The lean of a card under a pointer at (x, y): its top toward a pointer above its middle, its side
 * toward one beside it, and where the glare sits, as shares of its width and height.
 */
export const tiltAt = (box: Box, x: number, y: number) => {
  const across = share(x, box.left, box.width);
  const down = share(y, box.top, box.height);
  return { rotateX: (0.5 - down) * 2 * TILT, rotateY: (across - 0.5) * 2 * TILT, across, down };
};
