'use client';

import React, { useEffect, useRef } from 'react';
import { styled } from '@mui/material/styles';
import { fontFamilies, pxToRem } from '@/theme';
import { pixCopy } from './pix-copy';
import { pixMetrics } from './pix-metrics';

export interface PixCopyCodeProps {
  code: string;
}

const Field = styled('textarea')(({ theme }) => ({
  boxSizing: 'border-box',
  inlineSize: '100%',
  minBlockSize: pixMetrics.code.minBlockSize,
  maxBlockSize: pixMetrics.code.maxBlockSize,
  resize: 'none',
  padding: pixMetrics.code.padding,
  borderRadius: pixMetrics.code.radius,
  border: `${pixMetrics.qr.borderWidth}px solid ${theme.vars.palette.surface.line}`,
  backgroundColor: theme.vars.palette.surface.field,
  color: theme.vars.palette.surface.ink,
  fontFamily: fontFamilies.mono,
  fontSize: pxToRem(pixMetrics.code.fontSize),
  lineHeight: pixMetrics.code.lineHeight,
  wordBreak: 'break-all',
}));

/**
 * O código copia e cola num campo selecionável: é para onde o cliente vai quando o aparelho recusa a cópia, e o toast
 * de falha aponta para ele. Nasce selecionado, para a cópia à mão ser um toque.
 */
const PixCopyCode: React.FC<PixCopyCodeProps> = ({ code }) => {
  const fieldRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    fieldRef.current?.select();
  }, [code]);

  return (
    <Field
      ref={fieldRef}
      readOnly
      value={code}
      aria-label={pixCopy.codeFieldLabel}
      onFocus={event => event.currentTarget.select()}
    />
  );
};

export default PixCopyCode;
