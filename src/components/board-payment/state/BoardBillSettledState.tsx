'use client';

import React from 'react';
import Link from 'next/link';
import { styled } from '@mui/material/styles';
import { Button, Icon } from '@/components/ui';
import { BOARD_ROUTE } from '@/routes/app-routes';
import { emptyStateMetrics, fontFamilies, pxToRem, typographyTokens } from '@/theme';
import { boardPaymentCopy } from '../board-payment-copy';
import { boardPaymentMetrics } from '../board-payment-metrics';

export type BoardBillSettledKind = 'paid' | 'nothing-due';

export interface BoardBillSettledStateProps {
  kind: BoardBillSettledKind;
  /** Falso na coluna do tablet deitado, que já é a conta. */
  showBillLink: boolean;
}

const Root = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  textAlign: 'center',
  gap: boardPaymentMetrics.settledGap,
  paddingBlock: emptyStateMetrics.paddingBlock,
  paddingInline: emptyStateMetrics.paddingInline,
});

const Circle = styled('span', {
  shouldForwardProp: prop => prop !== 'kind',
})<{ kind: BoardBillSettledKind }>(({ theme, kind }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  inlineSize: emptyStateMetrics.circleSize,
  blockSize: emptyStateMetrics.circleSize,
  borderRadius: '50%',
  backgroundColor:
    kind === 'paid' ? theme.vars.palette.toneOnCard.paidTile.backgroundColor : theme.vars.palette.surface.field,
  color: kind === 'paid' ? theme.vars.palette.toneOnCard.paidTile.color : theme.vars.palette.surface.muted,
}));

const Title = styled('h2')(({ theme }) => ({
  ...typographyTokens.h3,
  margin: 0,
  color: theme.vars.palette.surface.ink,
}));

const Description = styled('p')(({ theme }) => ({
  margin: 0,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(emptyStateMetrics.descriptionFontSize),
  lineHeight: emptyStateMetrics.descriptionLineHeight,
  color: theme.vars.palette.surface.muted,
  textWrap: 'pretty',
}));

/** RF-19: conta paga ou sem nada a pagar. O estado ocupa o lugar do formulário, nunca convive com ele. */
const BoardBillSettledState: React.FC<BoardBillSettledStateProps> = ({ kind, showBillLink }) => {
  const isPaid = kind === 'paid';

  return (
    <Root role="status">
      <Circle kind={kind}>
        <Icon name={isPaid ? 'check_circle' : 'receipt_long'} fill={isPaid} size={emptyStateMetrics.iconSize} />
      </Circle>
      <Title>{isPaid ? boardPaymentCopy.paidTitle : boardPaymentCopy.nothingDueTitle}</Title>
      <Description>{isPaid ? boardPaymentCopy.paidDescription : boardPaymentCopy.nothingDueDescription}</Description>
      {showBillLink && (
        <Button component={Link} href={BOARD_ROUTE} variant="neutral" size="md">
          {boardPaymentCopy.seeBill}
        </Button>
      )}
    </Root>
  );
};

export default BoardBillSettledState;
