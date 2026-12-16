import { useState } from 'react';

import type { Module } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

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

type Edited = { readonly riven: Module; readonly weapon: Weapon };

/**
 * The riven edited, its dialog in the manager's place till it closes (ABA-510), and the riven focus
 * goes back to then: the one saved, or the one edited.
 */
const useEdit = (props: RivenManagerProps, setErrors: Errors) => {
  const [edited, setEdited] = useState<Edited>();
  const [returnTo, setReturnTo] = useState<string>();
  const handleEdit = (riven: Module) => {
    const weapon = props.weaponOf(riven);
    setReturnTo(riven.id);
    if (weapon === undefined) setErrors([`${riven.name}: its weapon isn’t in the library`]);
    else setEdited({ riven, weapon });
  };
  const edit = edited && {
    weapon: edited.weapon,
    traits: props.traits,
    readText: props.readText,
    editing: { riven: edited.riven, builds: props.buildsWith(edited.riven.id) },
    isOpen: true,
    onOpenChange: () => {
      setEdited(undefined);
    },
    onSave: async (riven: Module) => {
      const errors = await props.onEdit(edited.riven, riven);
      if (errors.length === 0) setReturnTo(riven.id);
      return errors;
    },
  };
  return { edit, returnTo, setReturnTo, handleEdit };
};

/**
 * The rivens by name, what went wrong last, and what each button does: Export, with nothing to
 * export, says so. What went wrong goes as the manager closes.
 */
export const useRivenManager = (props: RivenManagerProps) => {
  const [errors, setErrors] = useState<readonly string[]>([]);
  const isEmpty = props.rivens.length === 0;
  const { handleEdit, setReturnTo, ...edit } = useEdit(props, setErrors);
  const deleting = useDelete(props, setErrors);
  return {
    ...deleting,
    ...edit,
    rivens: byName(props.rivens),
    isEmpty,
    errors,
    exporting: isEmpty ? { disabledReason: 'No rivens to export yet' } : {},
    handleAction: (riven: Module, action: string) => {
      if (action === 'edit') handleEdit(riven);
      else deleting.handleAsk(riven);
    },
    handleOpenChange: (isOpen: boolean) => {
      setErrors([]);
      setReturnTo(undefined);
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
