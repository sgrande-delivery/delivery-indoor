'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { styled } from '@mui/material/styles';
import FieldShell, { ERROR_ICON, FieldControl, FieldIcon } from '@/components/ui/Field';
import { formatCentsPlain } from '@/helpers/money';
import type { Cents } from '@/types/board-payment';
import { VisuallyHidden } from '@/components/ui';
import { fontFamilies, fontWeights, inputMetrics, pxToRem } from '@/theme';
import { amountCopy } from './amount-copy';
import { amountMetrics } from './amount-metrics';
import { centsFromDigits, sanitizeAmountDigits } from './board-payment-amount';

export interface CustomAmountFieldProps {
  /** O estado: os dígitos, e nunca o texto formatado, para a máscara não brigar com o cursor. */
  digits: string;
  onChange: (digits: string) => void;
  /** A mensagem escrita abaixo do campo, ou `null`. */
  error: string | null;
  /** Depois de uma tentativa de pagar o erro é anunciado; sem tentativa ele só aparece, porque nasce sozinho. */
  isErrorAnnounced: boolean;
  /** Do dono do campo: é ele quem decide quando o foco vai para o input. */
  inputRef: React.RefObject<HTMLInputElement | null>;
}

const Prefix = styled('span')(({ theme }) => ({
  marginInlineEnd: amountMetrics.fieldPrefixGap,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(inputMetrics.fontSize),
  fontWeight: fontWeights.bold,
  color: theme.vars.palette.surface.muted,
}));

const ErrorText = styled('p')(({ theme }) => ({
  margin: 0,
  marginBlockStart: inputMetrics.helperGap,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(inputMetrics.helperFontSize),
  fontWeight: inputMetrics.helperFontWeight,
  lineHeight: inputMetrics.helperLineHeight,
  color: theme.vars.palette.error.main,
}));

function formatDigits(digits: string): string {
  const cents: Cents | null = centsFromDigits(digits);

  return cents === null ? '' : formatCentsPlain(cents);
}

/**
 * O valor livre: campo de dígitos que enche da direita para a esquerda (`5` é 0,05; `5000` é 50,00), com o `R$` fora do
 * texto editável. O texto exibido é derivado dos dígitos; o que o cliente digita, formatado, volta a ser dígitos aqui.
 */
const CustomAmountField: React.FC<CustomAmountFieldProps> = ({
  digits,
  onChange,
  error,
  isErrorAnnounced,
  inputRef,
}) => {
  const id = useId();
  const errorId = `${id}-error`;
  const displayed = formatDigits(digits);
  const announcement = error !== null && isErrorAnnounced ? error : '';
  const [announced, setAnnounced] = useState('');

  const mountedAnnouncementRef = useRef(announcement);
  const hasChangedRef = useRef(false);

  // o que já estava na tela ao montar (o giro do tablet remonta o campo) não é anunciado de novo; só o que muda depois
  useEffect(() => {
    if (!hasChangedRef.current && announcement === mountedAnnouncementRef.current) {
      return;
    }

    hasChangedRef.current = true;
    setAnnounced(announcement);
  }, [announcement]);

  function handleChange(event: React.ChangeEvent<HTMLInputElement>): void {
    const next = sanitizeAmountDigits(event.target.value);
    const isDeletion = event.target.value.length < displayed.length;

    // apagar até o zero esvazia o campo: sem isto o "0,00" nunca deixaria de ser valor
    onChange(next === '0' && isDeletion ? '' : next);
  }

  return (
    <FieldShell controlId={`${id}-input`} label={amountCopy.fieldLabel} hasError={error !== null}>
      <FieldControl
        inputRef={inputRef}
        id={`${id}-input`}
        value={displayed}
        onChange={handleChange}
        error={error !== null}
        placeholder={amountCopy.fieldPlaceholder}
        autoComplete="off"
        startAdornment={<Prefix>{amountCopy.fieldPrefix}</Prefix>}
        endAdornment={error === null ? undefined : <FieldIcon name={ERROR_ICON} placement="end" hasError />}
        inputProps={{
          inputMode: 'numeric',
          enterKeyHint: 'done',
          'aria-invalid': error !== null,
          'aria-describedby': error === null ? undefined : errorId,
        }}
      />
      {error !== null && <ErrorText id={errorId}>{error}</ErrorText>}
      <VisuallyHidden role="alert">{announced}</VisuallyHidden>
    </FieldShell>
  );
};

export default CustomAmountField;
