'use client';

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { CPF_MASK, isCpfValid } from '@/helpers/cpf';
import { applyInputMask } from '@/helpers/masked-input';
import { cardCopy } from './card-copy';
import type { CardSecureFieldName } from './collectors/collector-types';

export type CardFieldName = 'holder_name' | 'document';
export type CardFormErrorName = CardFieldName | CardSecureFieldName;
export type CardFormErrors = Partial<Record<CardFormErrorName, string>>;

export interface CardFormValues {
  holderName: string;
  document: string;
}

export type CardFormField = keyof CardFormValues;
export type CardFormInputRefs = Record<CardFormField, RefObject<HTMLInputElement>>;

export interface CardHolderInput {
  holderName: string;
  document: string;
}

export interface UseCardPaymentForm {
  values: CardFormValues;
  errors: CardFormErrors;
  inputRefs: CardFormInputRefs;
  setHolderName: (value: string) => void;
  handleDocumentChange: (input: HTMLInputElement) => void;
  resetSecureFieldValidity: (field: CardSecureFieldName) => void;
  setSecureFieldValidity: (field: CardSecureFieldName, message: string | null) => void;
  validate: () => CardHolderInput | null;
  markDenied: () => void;
}

const EMPTY_VALUES: CardFormValues = { holderName: '', document: '' };

const SECURE_FIELDS: CardSecureFieldName[] = ['number', 'expiration_date', 'cvv'];

const SECURE_REQUIRED: Record<CardSecureFieldName, string> = {
  number: 'Informe o número do cartão.',
  expiration_date: 'Informe a validade do cartão.',
  cvv: 'Informe o código de segurança.',
};

const FIELD_ORDER: CardFormField[] = ['holderName', 'document'];

const FIELD_NAMES: Record<CardFormField, CardFieldName> = {
  holderName: 'holder_name',
  document: 'document',
};

function findFirstInvalid(errors: CardFormErrors): CardFormField | null {
  return FIELD_ORDER.find(field => errors[FIELD_NAMES[field]] !== undefined) ?? null;
}

function validateValues(values: CardFormValues): CardFormErrors {
  const errors: CardFormErrors = {};

  if (values.holderName.trim() === '') {
    errors.holder_name = cardCopy.holderRequired;
  }

  if (!isCpfValid(values.document)) {
    errors.document = cardCopy.documentInvalid;
  }

  return errors;
}

/** Nome e CPF vivem só neste estado: o formulário desmonta com o passo, e eles saem junto. */
export function useCardPaymentForm(isSubmitting: boolean): UseCardPaymentForm {
  const [values, setValues] = useState<CardFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<CardFormErrors>({});
  const [focusTarget, setFocusTarget] = useState<CardFormField | null>(null);
  const secureValidity = useRef<Record<CardSecureFieldName, boolean>>({
    number: false,
    expiration_date: false,
    cvv: false,
  });
  const holderNameRef = useRef<HTMLInputElement>(null);
  const documentRef = useRef<HTMLInputElement>(null);
  const inputRefs: CardFormInputRefs = useMemo(() => ({ holderName: holderNameRef, document: documentRef }), []);

  useEffect(() => {
    if (focusTarget === null || isSubmitting) {
      return;
    }

    inputRefs[focusTarget].current?.focus();
    setFocusTarget(null);
  }, [focusTarget, isSubmitting, inputRefs]);

  function setHolderName(value: string): void {
    setValues(current => ({ ...current, holderName: value }));
    setErrors(current => ({ ...current, holder_name: undefined }));
  }

  function handleDocumentChange(input: HTMLInputElement): void {
    const formatted = applyInputMask(input, values.document, CPF_MASK);

    setValues(current => ({ ...current, document: formatted }));
    setErrors(current => ({ ...current, document: undefined }));
  }

  function resetSecureFieldValidity(field: CardSecureFieldName): void {
    secureValidity.current[field] = false;
  }

  function setSecureFieldValidity(field: CardSecureFieldName, message: string | null): void {
    secureValidity.current[field] = message === null;
    setErrors(current => ({ ...current, [field]: message ?? undefined }));
  }

  function validate(): CardHolderInput | null {
    const nextErrors = validateValues(values);

    SECURE_FIELDS.forEach(field => {
      if (!secureValidity.current[field]) {
        nextErrors[field] = errors[field] ?? SECURE_REQUIRED[field];
      }
    });

    setErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) {
      setFocusTarget(findFirstInvalid(nextErrors));

      return null;
    }

    return { holderName: values.holderName.trim(), document: CPF_MASK.digits(values.document) };
  }

  function markDenied(): void {
    setErrors({ number: cardCopy.numberDenied });
  }

  return {
    values,
    errors,
    inputRefs,
    setHolderName,
    handleDocumentChange,
    resetSecureFieldValidity,
    setSecureFieldValidity,
    validate,
    markDenied,
  };
}
