'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { attendanceCopy } from '@/components/board/actions/attendance-copy';
import { useIsOffline } from '@/providers/connectivity/ConnectivityProvider';
import type { BoardPaymentOptions } from '@/types/board-payment';
import { typographyTokens } from '@/theme';
import PayNowLine from './amount/PayNowLine';
import { boardPaymentMetrics } from './board-payment-metrics';

export interface BoardPaymentFooterProps {
  /** Só o celular tem "Você paga agora" no rodapé: no tablet em pé o valor vai no resumo, e no deitado, no CTA. */
  options?: BoardPaymentOptions;
}

const Root = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  gap: boardPaymentMetrics.pageFooterGap,
});

const Offline = styled('p')(({ theme }) => ({
  ...typographyTokens.caption,
  margin: 0,
  textAlign: 'center',
  color: theme.vars.palette.surface.muted,
  textWrap: 'pretty',
}));

/**
 * O rodapé do pagamento. No celular, "Você paga agora" com o valor resolvido (ou "—") acima do lugar do CTA; com a rede
 * fora, a frase de offline ocupa o lugar do CTA, porque o app nunca promete pagar sem rede. Quem o hospeda só o monta
 * quando há algo a mostrar.
 */
const BoardPaymentFooter: React.FC<BoardPaymentFooterProps> = ({ options }) => {
  const isOffline = useIsOffline();

  return (
    <Root>
      {options !== undefined && <PayNowLine options={options} />}
      {isOffline && <Offline role="status">{attendanceCopy.payOffline}</Offline>}
    </Root>
  );
};

export default BoardPaymentFooter;
