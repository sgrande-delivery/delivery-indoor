'use client';

import React from 'react';
import { Overlay } from '@/components/ui';
import { useRestaurant } from '@/hooks/use-restaurant';
import { useBoardPayment } from '@/providers/board-payment';
import { useBoardSession } from '@/providers/board-session';
import { pixCopy } from '../pix/pix-copy';
import PaymentToastAnnouncer from '../steps/PaymentToastAnnouncer';
import { cardCopy } from './card-copy';
import CardPaymentStep from './CardPaymentStep';

/** O passo do cartão no tablet deitado: o `Overlay` de 540 sobre a conta. */
const CardPanel: React.FC = () => {
  const { closeCardStep, isCardBusy } = useBoardPayment();
  const session = useBoardSession();
  const restaurant = useRestaurant();

  return (
    <Overlay
      open
      onClose={() => {
        if (!isCardBusy) {
          closeCardStep();
        }
      }}
      header={{
        title: cardCopy.title,
        subtitle: pixCopy.storeLine(
          restaurant.data?.name ?? null,
          session.status === 'ready' ? session.movement.board.number : null
        ),
      }}
    >
      <CardPaymentStep layout="panel" />
      <PaymentToastAnnouncer />
    </Overlay>
  );
};

export default CardPanel;
