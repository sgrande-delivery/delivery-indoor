import type { PaymentChannel } from '@/types/board-payment';
import type { CardCollector } from './collector-types';
import { mercadoPagoCardCollector } from './mercadopago/mercadopago-card-collector';

const COLLECTORS: Record<string, CardCollector | undefined> = {
  'card:mercadopago': mercadoPagoCardCollector,
};

export function resolveCollector(channel: PaymentChannel, provider: string): CardCollector | null {
  return COLLECTORS[`${channel}:${provider}`] ?? null;
}
