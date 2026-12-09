import { DropZone, FileTrigger, Text } from 'react-aria-components';

import { Button } from '../Button/Button';
import { IMAGE_TYPES } from '../images';
import { Kbd } from '../Kbd/Kbd';
import * as styles from './ImageDrop.css';
import { useImageDrop } from './ImageDrop.hooks';

export type ImageDropProps = {
  /** What to drop: "Drop a screenshot of the arsenal". */
  readonly title: string;
  readonly onImage: (image: File) => void;
  /** The last image couldn't be used, and why. */
  readonly error?: string;
  /** The last image is being read. */
  readonly isReading?: boolean;
};

/** Takes a screenshot dropped on it, chosen from the files, or pasted anywhere on the page. */
export const ImageDrop = (props: ImageDropProps) => {
  const { handleDrop, handleSelect, getDropOperation, pasteKeys } = useImageDrop(props);
  return (
    <DropZone className={styles.zone} onDrop={handleDrop} getDropOperation={getDropOperation}>
      <Text slot="label" className={styles.title}>
        {props.isReading === true ? 'Reading the screenshot…' : props.title}
      </Text>
      <div className={styles.how}>
        <span>Drop it here, paste it with</span>
        <Kbd keys={pasteKeys} />
        <span>anywhere, or</span>
        <FileTrigger acceptedFileTypes={[...IMAGE_TYPES]} onSelect={handleSelect}>
          <Button size="md">Choose a file</Button>
        </FileTrigger>
      </div>
      {props.error !== undefined && (
        <p className={styles.error} role="alert">
          {props.error}
        </p>
      )}
    </DropZone>
  );
};
