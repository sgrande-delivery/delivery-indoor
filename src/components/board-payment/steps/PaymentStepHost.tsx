'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import useMediaQuery from '@mui/material/useMediaQuery';
import { tabletLandscapeMediaQuery, tabletShellMediaQuery } from '@/components/shell/shell-metrics';
import { isChargeTerminal, useBoardCharge } from '@/providers/board-charge';
import { useBoardPayment } from '@/providers/board-payment';
import { BOARD_PAYMENT_ROUTE, BOARD_ROUTE } from '@/routes/app-routes';
import CardFullScreen from '../card/CardFullScreen';
import CardPanel from '../card/CardPanel';
import PaymentFullScreen from './PaymentFullScreen';
import PaymentPanel from './PaymentPanel';
import { flushPendingLeave } from './use-leave-to-board';

/**
 * O lugar da espera nos tablets, que são portais e por isso só montam depois da hidratação (`useMediaQuery` começa
 * falso). No celular a espera é a própria página de `/board/payment`, e quem a desenha é ela; aqui só se mantém a
 * noção de "a espera está à vista", de que dependem o "Confirmado às" e o aviso da coluna.
 *
 * A espera está à vista na conta e em `/board/payment` no tablet, e só em `/board/payment` no celular. Entrar em
 * `/board/payment` com uma tentativa a reabre; sair do lugar em que ela aparece a fecha sem cancelar; um desfecho que
 * chega com a espera fechada a reabre, porque não há como o cliente saber dele de outro jeito.
 */
const PaymentStepHost: React.FC = () => {
  const pathname = usePathname();
  const isTablet = useMediaQuery(tabletShellMediaQuery);
  const isLandscape = useMediaQuery(tabletLandscapeMediaQuery);
  const { attempt, openView, closeView } = useBoardCharge();
  const { step: paymentStep, closeCardStep } = useBoardPayment();
  // `useMediaQuery` começa falso e só acorda depois da hidratação: até lá o tablet em `/board` não conta como lugar da espera
  const [isFormatResolved, setIsFormatResolved] = useState(false);
  const openViewRef = useRef(openView);
  const chargeId = attempt?.chargeId ?? null;
  const isOnPaymentRoute = pathname === BOARD_PAYMENT_ROUTE;
  const isVisibleRoute = isOnPaymentRoute || (isTablet && pathname === BOARD_ROUTE);
  const isViewOpen = attempt?.isViewOpen ?? false;
  const isTerminal = isChargeTerminal(attempt);

  useEffect(() => {
    openViewRef.current = openView;
  }, [openView]);

  useEffect(() => {
    setIsFormatResolved(true);
  }, []);

  useEffect(() => {
    if (!isOnPaymentRoute) {
      flushPendingLeave();
    }
  }, [isOnPaymentRoute]);

  useEffect(() => {
    if (chargeId !== null && isOnPaymentRoute) {
      openViewRef.current();
    }
  }, [chargeId, isOnPaymentRoute]);

  useEffect(() => {
    if (isFormatResolved && isViewOpen && !isVisibleRoute) {
      closeView();
    }
  }, [isFormatResolved, isViewOpen, isVisibleRoute, closeView]);

  useEffect(() => {
    if (isTerminal && !isViewOpen && isVisibleRoute) {
      openViewRef.current();
    }
  }, [isTerminal, isViewOpen, isVisibleRoute]);

  const isCardStepOpen = paymentStep === 'card' && attempt === null;

  // o passo do cartão não sobrevive a sair do lugar em que ele aparece: nome e dados não ficam esperando
  useEffect(() => {
    if (isCardStepOpen && !isVisibleRoute) {
      closeCardStep();
    }
  }, [isCardStepOpen, isVisibleRoute, closeCardStep]);

  if (isCardStepOpen && isTablet && isVisibleRoute) {
    return isLandscape ? <CardPanel /> : <CardFullScreen />;
  }

  if (attempt === null || !isViewOpen || !isTablet || !isVisibleRoute) {
    return null;
  }

  return isLandscape ? <PaymentPanel /> : <PaymentFullScreen />;
};

export default PaymentStepHost;
