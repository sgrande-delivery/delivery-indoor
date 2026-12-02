import { PAY_OFFLINE_MESSAGE } from '@/helpers/pay-offline-copy';

export const attendanceCopy = {
  callWaiter: 'Chamar garçom',
  waiterShort: 'Garçom',
  waiterCalledLead: 'Garçom chamado',
  waiterCalledAt: (clock: string) => `às ${clock}`,
  waiterCalled: (clock: string) => `Garçom chamado às ${clock}`,
  orderMore: 'Pedir mais',
  payBill: 'Pagar conta',
  payOffline: PAY_OFFLINE_MESSAGE,
  requestBill: 'Pedir a conta',
  billRequested: (clock: string) => `Conta pedida às ${clock}`,
  waiterFailed: 'Não foi possível chamar o garçom.',
  billFailed: 'Não foi possível pedir a conta.',
  throttled: 'Muitos pedidos seguidos. Aguarde um instante.',
  retry: 'Tentar de novo',
} as const;
