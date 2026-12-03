import type { PaymentChannel } from '@/types/board-payment';

export const chargeMessages = {
  notCanceled: (validUntil: string | null, channel: PaymentChannel) => {
    if (channel === 'card') {
      return 'Não conseguimos cancelar o pagamento anterior. Se ele passar, a conta mostra.';
    }

    return validUntil === null
      ? 'Não conseguimos cancelar o Pix anterior. Se for pago, a conta mostra.'
      : `Não conseguimos cancelar o Pix anterior. Ele vale até ${validUntil}; se for pago, a conta mostra.`;
  },
  cancelFailed: (channel: PaymentChannel) =>
    channel === 'card' ? 'Não conseguimos cancelar o pagamento agora.' : 'Não conseguimos cancelar o Pix agora.',
  retry: 'Tentar de novo',
  canceledByServer: 'A cobrança foi cancelada.',
} as const;
