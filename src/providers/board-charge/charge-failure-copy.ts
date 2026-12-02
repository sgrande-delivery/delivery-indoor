export const chargeFailureCopy = {
  throttled: 'Muitas tentativas seguidas. Aguarde um instante e tente de novo.',
  chargeNotFound: 'Não encontramos este pagamento. Confira a conta da mesa.',
  resuming: 'Buscando o seu pagamento…',
  refreshFailed: 'Não conseguimos atualizar o pagamento.',
  tableClosed: 'Esta mesa foi fechada. Chame o garçom.',
  billPaid: 'Esta conta já foi paga.',
  channelUnavailable: 'Esta forma de pagamento não está disponível agora. Escolha outra ou chame o garçom.',
} as const;

const MESSAGES_BY_CODE = new Map<string, string>([
  ['board_charge_movement_freed', chargeFailureCopy.tableClosed],
  ['board_movement_closed', chargeFailureCopy.tableClosed],
  ['board_charge_movement_paid', chargeFailureCopy.billPaid],
  ['board_charge_channel_unavailable', chargeFailureCopy.channelUnavailable],
]);

/** A frase própria de um código que a tela traduz. Código fora do mapa devolve `null`, e quem chama mostra o genérico com o código. */
export function messageForChargeCode(code: string | undefined): string | null {
  return code === undefined ? null : (MESSAGES_BY_CODE.get(code) ?? null);
}
