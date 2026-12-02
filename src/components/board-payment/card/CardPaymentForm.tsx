'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { Icon, Input } from '@/components/ui';
import { checkoutMetrics, fontFamilies, pxToRem } from '@/theme';
import { cardCopy } from './card-copy';
import type { CardFormErrors, CardFormInputRefs, CardFormValues } from './use-card-payment-form';

export interface CardPaymentFormProps {
  formId: string;
  values: CardFormValues;
  errors: CardFormErrors;
  inputRefs: CardFormInputRefs;
  secureFields: React.ReactNode;
  isSubmitting: boolean;
  isShared: boolean;
  onHolderNameChange: (value: string) => void;
  onDocumentChange: (input: HTMLInputElement) => void;
  onSubmit: () => void;
}

const HOLDER_MAX_LENGTH = 100;

const { cardForm } = checkoutMetrics;

const Root = styled('form')({
  display: 'flex',
  flexDirection: 'column',
  gap: cardForm.gap,
  textAlign: 'start',
});

const Note = styled('p')(({ theme }) => ({
  display: 'flex',
  alignItems: 'flex-start',
  gap: cardForm.note.gap,
  margin: 0,
  paddingBlockStart: cardForm.note.paddingBlockStart,
  paddingInline: cardForm.note.paddingInline,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(cardForm.note.fontSize),
  lineHeight: cardForm.note.lineHeight,
  color: theme.vars.palette.surface.muted,
}));

/** Os campos seguros do provedor, o nome e o CPF do titular, e a nota de que o número não passa pela loja. */
const CardPaymentForm: React.FC<CardPaymentFormProps> = ({
  formId,
  values,
  errors,
  inputRefs,
  secureFields,
  isSubmitting,
  isShared,
  onHolderNameChange,
  onDocumentChange,
  onSubmit,
}) => {
  function handleSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    onSubmit();
  }

  return (
    <Root id={formId} noValidate onSubmit={handleSubmit}>
      {secureFields}
      <Input
        label={cardCopy.holderLabel}
        value={values.holderName}
        inputRef={inputRefs.holderName}
        autoComplete="off"
        disabled={isSubmitting}
        error={errors.holder_name !== undefined}
        helperText={errors.holder_name}
        inputProps={{ maxLength: HOLDER_MAX_LENGTH, autoCapitalize: 'characters' }}
        onChange={event => onHolderNameChange(event.target.value)}
      />
      <Input
        label={cardCopy.documentLabel}
        value={values.document}
        inputRef={inputRefs.document}
        autoComplete="off"
        inputProps={{ inputMode: 'numeric' }}
        disabled={isSubmitting}
        error={errors.document !== undefined}
        helperText={errors.document}
        onChange={event => {
          if (event.target instanceof HTMLInputElement) {
            onDocumentChange(event.target);
          }
        }}
      />
      <Note>
        <Icon name="lock" size={cardForm.note.iconSize} />
        <span>{isShared ? `${cardCopy.securityNote} ${cardCopy.tabletNote}` : cardCopy.securityNote}</span>
      </Note>
    </Root>
  );
};

export default CardPaymentForm;
