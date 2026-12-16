import { useState } from 'react';

import type { Module } from '@abacus/data/schema/module';

import { download } from '@/user/download';
import { EXPORT_NAME } from '@/user/userFiles';

import { byName, deletionText } from '../keptRivens';
import type { RivenManagerProps } from './RivenManager';

type Errors = (errors: readonly string[]) => void;

/** The riven asked about, if any: a delete asks first, and goes through once confirmed. */
const useDelete = ({ buildsWith, onDelete }: RivenManagerProps, setErrors: Errors) => {
  const [asked, setAsked] = useState<Module>();
  return {
    handleAsk: setAsked,
    question: {
      title: `Delete ${asked?.name ?? ''}?`,
      text: deletionText(asked === undefined ? [] : buildsWith(asked.id)),
      isOpen: asked !== undefined,
      onOpenChange: (isOpen: boolean) => {
        if (!isOpen) setAsked(undefined);
      },
      onConfirm: () => {
        if (asked !== undefined) void onDelete(asked.id).then(setErrors);
      },
    },
  };
};

/**
 * The rivens by name, what went wrong last, and what each button does: Export, with nothing to
 * export, says so. What went wrong goes as the manager closes.
 */
export const useRivenManager = (props: RivenManagerProps) => {
  const [errors, setErrors] = useState<readonly string[]>([]);
  const isEmpty = props.rivens.length === 0;
  return {
    ...useDelete(props, setErrors),
    rivens: byName(props.rivens),
    isEmpty,
    errors,
    exporting: isEmpty ? { disabledReason: 'No rivens to export yet' } : {},
    handleOpenChange: (isOpen: boolean) => {
      setErrors([]);
      props.onOpenChange(isOpen);
    },
    handleExport: () => {
      download(props.exported(), EXPORT_NAME);
    },
    handleImport: (files: FileList | null) => {
      void files?.[0]?.text().then(props.onImport).then(setErrors);
    },
  };
};
