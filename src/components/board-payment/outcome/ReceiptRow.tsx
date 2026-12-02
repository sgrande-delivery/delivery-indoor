'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { fontFamilies, fontWeights, pxToRem } from '@/theme';
import { outcomeMetrics } from './outcome-metrics';

export interface ReceiptRowProps {
  label: string;
  children: React.ReactNode;
}

const Root = styled('div')({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: outcomeMetrics.card.gap,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(outcomeMetrics.card.rowFontSize),
});

const Label = styled('span')(({ theme }) => ({
  color: theme.vars.palette.surface.muted,
}));

const Value = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: outcomeMetrics.card.methodGap,
  fontWeight: fontWeights.bold,
  color: theme.vars.palette.surface.ink,
  textAlign: 'end',
}));

const ReceiptRow: React.FC<ReceiptRowProps> = ({ label, children }) => {
  return (
    <Root>
      <Label>{label}</Label>
      <Value>{children}</Value>
    </Root>
  );
};

export default ReceiptRow;
