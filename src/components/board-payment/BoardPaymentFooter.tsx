'use client';

import React, { useRef } from 'react';
import { styled } from '@mui/material/styles';
import { attendanceCopy } from '@/components/board/actions/attendance-copy';
import { usePaymentToastAnchor } from '@/providers/board-charge/payment-toast';
import { useIsOffline } from '@/providers/connectivity/ConnectivityProvider';
import type { BoardPaymentOptions } from '@/types/board-payment';
import PaymentCta from './cta/PaymentCta';
import type { PaymentMethodOption, PaymentPlacement } from './options/payment-methods';
import { typographyTokens } from '@/theme';
import PayNowLine from './amount/PayNowLine';
import { boardPaymentMetrics } from './board-payment-metrics';

export interface BoardPaymentFooterProps {
  placement: PaymentPlacement;
  /** Sem ela só há a frase de offline: o rodapé existe, e o formulário não. */
  options?: BoardPaymentOptions;
  methods?: readonly PaymentMethodOption[];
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
 * O rodapé do pagamento. Só o celular tem "Você paga agora" (no tablet em pé o valor vai no resumo, e no deitado, no CTA),
 * acima do CTA da forma marcada. Com a rede fora o CTA fica desabilitado, e não desmontado: o diálogo de nome aberto é dele. A frase de offline
 * o acompanha, porque o app nunca promete pagar sem rede. Quem o hospeda só o monta quando há algo a mostrar.
 */
const BoardPaymentFooter: React.FC<BoardPaymentFooterProps> = ({ placement, options, methods }) => {
  const isOffline = useIsOffline();
  const rootRef = useRef<HTMLDivElement>(null);

  usePaymentToastAnchor(rootRef);

  return (
    <Root ref={rootRef}>
      {placement === 'page' && options !== undefined && <PayNowLine options={options} />}
      {options !== undefined && methods !== undefined && <PaymentCta options={options} methods={methods} />}
      {isOffline && <Offline role="status">{attendanceCopy.payOffline}</Offline>}
    </Root>
  );
};

export default BoardPaymentFooter;
