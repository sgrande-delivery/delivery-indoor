export const chargeMessages = {
  notCanceled: (validUntil: string | null) =>
    validUntil === null
      ? 'Não conseguimos cancelar o Pix anterior. Se for pago, a conta mostra.'
      : `Não conseguimos cancelar o Pix anterior. Ele vale até ${validUntil}; se for pago, a conta mostra.`,
  cancelFailed: 'Não conseguimos cancelar o Pix agora.',
  retry: 'Tentar de novo',
  canceledByServer: 'A cobrança foi cancelada.',
} as const;
