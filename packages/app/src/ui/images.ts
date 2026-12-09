/** The image types a screenshot comes as. */
export const IMAGE_TYPES: readonly string[] = ['image/png', 'image/jpeg', 'image/webp'];

export const isImage = (type: string): boolean => IMAGE_TYPES.includes(type);

/** The first image among files dropped, chosen or pasted, if any. */
export const firstImage = (files: Iterable<File> | null | undefined): File | undefined =>
  [...(files ?? [])].find((file) => isImage(file.type));

/** The keys that paste, as this computer labels them. */
export const pasteKeys = (userAgent: string): readonly string[] =>
  /Mac|iPhone|iPad/.test(userAgent) ? ['⌘', 'V'] : ['Ctrl', 'V'];
