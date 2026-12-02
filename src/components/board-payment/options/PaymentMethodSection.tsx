'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { useRestaurant } from '@/hooks/use-restaurant';
import { fontFamilies, pxToRem, typographyTokens } from '@/theme';
import { boardPaymentCopy } from '../board-payment-copy';
import { boardPaymentMetrics } from '../board-payment-metrics';
import PaymentMethodList from './PaymentMethodList';
import type { PaymentMethodKey } from '@/types/board-payment';
import type { PaymentMethodOption, PaymentPlacement } from './payment-methods';

export interface PaymentMethodSectionProps {
  methods: readonly PaymentMethodOption[];
  placement: PaymentPlacement;
  selectedKey: PaymentMethodKey | null;
  onSelect: (key: PaymentMethodKey) => void;
}

const Root = styled('section')({
  display: 'flex',
  flexDirection: 'column',
  gap: boardPaymentMetrics.sectionGap,
});

const Label = styled('h2')(({ theme }) => ({
  ...typographyTokens.label,
  margin: 0,
  color: theme.vars.palette.surface.muted,
}));

const Note = styled('p', {
  shouldForwardProp: prop => prop !== 'isSheet',
})<{ isSheet: boolean }>(({ theme, isSheet }) => ({
  margin: 0,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(isSheet ? boardPaymentMetrics.sheetNoteFontSize : boardPaymentMetrics.noteFontSize),
  lineHeight: isSheet ? boardPaymentMetrics.sheetNoteLineHeight : boardPaymentMetrics.noteLineHeight,
  color: theme.vars.palette.surface.muted,
  textWrap: 'pretty',
}));

function resolveNote(placement: PaymentPlacement, storeName: string | null): string {
  if (placement === 'page') {
    return boardPaymentCopy.noteStore(storeName);
  }

  return placement === 'sheet' ? boardPaymentCopy.noteSheet : boardPaymentCopy.noteColumn;
}

/** O rótulo, a lista e a nota de que as opções são da loja. A nota vai abaixo do rótulo no celular e abaixo da lista no tablet. */
const PaymentMethodSection: React.FC<PaymentMethodSectionProps> = ({ methods, placement, selectedKey, onSelect }) => {
  const labelId = React.useId();
  const restaurant = useRestaurant();
  const name = restaurant.data?.name?.trim();
  const note = <Note isSheet={placement === 'sheet'}>{resolveNote(placement, name ? name : null)}</Note>;

  return (
    <Root>
      <Label id={labelId}>{boardPaymentCopy.sectionLabel}</Label>
      {placement === 'page' && note}
      <PaymentMethodList
        methods={methods}
        placement={placement}
        labelledBy={labelId}
        selectedKey={selectedKey}
        onSelect={onSelect}
      />
      {placement !== 'page' && note}
    </Root>
  );
};

export default PaymentMethodSection;
