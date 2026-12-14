import { DropZone, FileTrigger, Text } from 'react-aria-components';

import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { IMAGE_TYPES } from '../images';
import { Kbd } from '../Kbd/Kbd';
import * as styles from './ImageDrop.css';
import { useImageDrop } from './ImageDrop.hooks';

export type ImageDropProps = {
  /** What to paste: "Paste a screenshot of the riven". */
  readonly title: string;
  readonly onImage: (image: File) => void;
  /** The last image couldn't be used, and why. */
  readonly error?: string;
  /** The last image is being read. */
  readonly isReading?: boolean;
};

/**
 * A row that takes a screenshot dropped on it, chosen from the files, or pasted anywhere on the
 * page (ABA-369).
 */
export const ImageDrop = (props: ImageDropProps) => {
  const { handleDrop, handleSelect, getDropOperation, pasteKeys, isReading } = useImageDrop(props);
  return (
    <DropZone className={styles.zone} onDrop={handleDrop} getDropOperation={getDropOperation}>
      <span className={isReading ? styles.spinner : styles.mark}>
        <Icon name={isReading ? 'spinner' : 'image'} />
      </span>
      <span className={styles.body}>
        <span>
          <Text slot="label" className={styles.title}>
            {isReading ? 'Reading the screenshot…' : props.title}
          </Text>
          {!isReading && (
            <>
              {' '}
              <span className={styles.how}>
                with <Kbd keys={pasteKeys} />, or drop it here
              </span>
            </>
          )}
        </span>
        {props.error !== undefined && (
          <span className={styles.error} role="alert">
            <Icon name="warning" />
            <span>{props.error}</span>
          </span>
        )}
      </span>
      <FileTrigger acceptedFileTypes={[...IMAGE_TYPES]} onSelect={handleSelect}>
        <Button size="sm">Choose a file</Button>
      </FileTrigger>
    </DropZone>
  );
};
