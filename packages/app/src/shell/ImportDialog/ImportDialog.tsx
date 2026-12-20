import type { Library } from '@abacus/data/load/library';

import { materialOf } from '@/mods/cards';
import type { ReadWord } from '@/ocr/words';
import { Button } from '@/ui/Button/Button';
import * as control from '@/ui/Control.css';
import { Dialog } from '@/ui/Dialog/Dialog';
import { Icon } from '@/ui/Icon/Icon';
import { ImageDrop } from '@/ui/ImageDrop/ImageDrop';

import type { Build } from '../builds';
import { MOD_SLOTS } from '../screenshotSlots';
import type { ReviewTile } from '../screenshotTiles';
import * as styles from './ImportDialog.css';
import { useImportDialog } from './ImportDialog.hooks';

export type ImportDialogProps = {
  readonly library: Library;
  readonly build: Build;
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
  /** The build as read, once the player has checked it. */
  readonly onReplace: (build: Build) => void;
  /** The words in a screenshot, and where (`ocr/readText`). */
  readonly readWords: (image: Blob) => Promise<readonly ReadWord[]>;
};

type Review = ReturnType<typeof useImportDialog>;
type TilesProps = { readonly tiles: readonly ReviewTile[] };

const Heading = ({ from, to }: Review['weapons']) => (
  <h3 className={styles.heading}>
    {to === undefined ? (
      from
    ) : (
      <>
        <span>{from}</span>
        <Icon name="arrowRight" />
        <span className={control.hidden}>{' replaced by '}</span>
        <span>{to}</span>
      </>
    )}
  </h3>
);

/** A slot's mod on its material, or a dashed tile; its slot and an inexact read for screen readers. */
const Tile = ({ label, item, isExact, isRiven = false }: ReviewTile) => {
  if (item === undefined)
    return (
      <li className={styles.empty}>
        <span className={control.hidden}>{isRiven ? `${label}: ` : `${label}: empty`}</span>
        {isRiven && <span className={styles.name}>Riven</span>}
      </li>
    );
  const material = styles.materials[materialOf(item)];
  return (
    <li className={isExact ? material : `${material} ${styles.inexact}`}>
      <span className={control.hidden}>{label}: </span>
      <span className={styles.name}>{item.name}</span>
      {!isExact && <span className={control.hidden}>, the closest name</span>}
      {!isExact && (
        <span className={styles.corner} aria-hidden="true">
          <Icon name="warning" />
        </span>
      )}
    </li>
  );
};

const Tiles = ({ tiles }: TilesProps) => (
  <div className={styles.tiles}>
    <ul className={styles.mods} aria-label="Mods">
      {tiles.slice(0, MOD_SLOTS).map((tile) => (
        <Tile key={tile.label} {...tile} />
      ))}
    </ul>
    <ul className={styles.side} aria-label="Arcane and exilus">
      {tiles.slice(MOD_SLOTS).map((tile) => (
        <Tile key={tile.label} {...tile} />
      ))}
    </ul>
  </div>
);

const Lines = ({ tiles, stance, leftOut }: TilesProps & Pick<Review, 'stance' | 'leftOut'>) => {
  const hasLegend = tiles.some(({ isExact }) => !isExact);
  const riven = tiles.find(({ isRiven }) => isRiven);
  return (
    <ul className={hasLegend ? styles.legendLines : styles.lines}>
      {hasLegend && (
        <li className={styles.legend}>
          <span className={styles.legendBadge} aria-hidden="true">
            <Icon name="warning" />
          </span>
          Closest match to what was read: check it
        </li>
      )}
      {stance !== undefined && <li>{stance}</li>}
      {riven !== undefined && (
        <li>{riven.label} holds a riven you haven’t saved: it stays empty till you add it</li>
      )}
      {leftOut !== undefined && <li>{leftOut}</li>}
      <li>Ranks aren’t read: each mod goes in at max rank</li>
    </ul>
  );
};

/**
 * A build read off a screenshot of the arsenal (ABA-109), in two steps: the screenshot, dropped,
 * chosen or pasted; then its slots as read, tiled as ModGrid lays them, to check before it replaces
 * the build (ABA-371).
 */
export const ImportDialog = (props: ImportDialogProps) => {
  const dialog = useImportDialog(props);
  const actions = dialog.tiles !== undefined && (
    <>
      <Button onPress={dialog.handleCancel}>Cancel</Button>
      <Button variant={dialog.isLosing ? 'danger' : 'primary'} onPress={dialog.handleReplace}>
        Replace build
      </Button>
    </>
  );
  return (
    <Dialog
      title="Import a build"
      detail="From a screenshot of its mods in the arsenal"
      isOpen={props.isOpen}
      onOpenChange={dialog.handleOpenChange}
      {...(actions === false ? {} : { actions })}
    >
      {dialog.tiles === undefined ? (
        <ImageDrop
          title="Paste the screenshot"
          onImage={dialog.handleImage}
          isReading={dialog.isReading}
          {...(dialog.error === undefined ? {} : { error: dialog.error })}
        />
      ) : (
        <div className={styles.review} role="region" aria-label="What was read" tabIndex={0}>
          <Heading {...dialog.weapons} />
          <Tiles tiles={dialog.tiles} />
          <Lines tiles={dialog.tiles} stance={dialog.stance} leftOut={dialog.leftOut} />
        </div>
      )}
    </Dialog>
  );
};
