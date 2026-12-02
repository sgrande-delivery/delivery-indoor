'use client';

import React from 'react';
import { VisuallyHidden } from '@/components/ui';
import { usePaymentAnnouncement } from '@/providers/board-charge/payment-toast';

/** A mensagem do toast para o leitor de tela, de dentro do diálogo: o toast fica fora dele e o `Modal` o esconde. */
const PaymentToastAnnouncer: React.FC = () => {
  return <VisuallyHidden role="status">{usePaymentAnnouncement()}</VisuallyHidden>;
};

export default PaymentToastAnnouncer;
