import { useEffect } from 'react';
import {
  type DragTypes,
  type DropItem,
  type FileDropItem,
  isFileDropItem,
} from 'react-aria-components';

import { firstImage, IMAGE_TYPES, isImage, pasteKeys } from '../images';
import type { ImageDropProps } from './ImageDrop';

const isImageFile = (item: DropItem): item is FileDropItem =>
  isFileDropItem(item) && isImage(item.type);

const readDropped = async (items: readonly DropItem[], onImage: (image: File) => void) => {
  const item = items.find(isImageFile);
  if (item !== undefined) onImage(await item.getFile());
};

/**
 * An image comes in three ways: dropped, chosen, or pasted anywhere on the page. A paste the drop
 * zone has taken itself, while focused, is not taken twice.
 */
export const useImageDrop = ({ onImage, isReading }: ImageDropProps) => {
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const image = firstImage(event.clipboardData?.files);
      if (event.defaultPrevented || image === undefined) return;
      event.preventDefault();
      onImage(image);
    };
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [onImage]);
  const handleDrop = ({ items }: { readonly items: readonly DropItem[] }) => {
    void readDropped(items, onImage);
  };
  const handleSelect = (files: FileList | null) => {
    const image = firstImage(files);
    if (image !== undefined) onImage(image);
  };
  return {
    handleDrop,
    handleSelect,
    getDropOperation: (types: DragTypes) =>
      IMAGE_TYPES.some((type) => types.has(type)) ? 'copy' : 'cancel',
    pasteKeys: pasteKeys(navigator.userAgent),
    isReading: isReading === true,
  } as const;
};
