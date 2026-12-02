'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import BoardScreen from '@/components/board/BoardScreen';
import { phoneOnlyStyle, tabletOnlyStyle } from '@/components/board/layout/format-visibility';
import BoardPaymentPage from './BoardPaymentPage';
import BoardPaymentSheet from './BoardPaymentSheet';
import { usePaymentPlacement } from './use-payment-placement';

const PhoneSlot = styled('div')({
  blockSize: '100%',
  ...phoneOnlyStyle,
});

const TabletSlot = styled('div')({
  blockSize: '100%',
  ...tabletOnlyStyle('block'),
});

/**
 * `/board/payment` nos três formatos. No celular é a página do pagamento; no tablet é a conta, que no deitado já traz
 * o formulário na coluna e no em pé recebe a folha por cima. A mesa vem da sessão, e nada aqui lê `?session`.
 */
const BoardPaymentRoute: React.FC = () => {
  const { isSheet } = usePaymentPlacement();

  return (
    <>
      <PhoneSlot>
        <BoardPaymentPage />
      </PhoneSlot>
      <TabletSlot>
        <BoardScreen />
      </TabletSlot>
      {isSheet && <BoardPaymentSheet />}
    </>
  );
};

export default BoardPaymentRoute;
