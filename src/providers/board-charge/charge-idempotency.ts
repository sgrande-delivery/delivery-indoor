import { randomUuid } from '@/helpers/random-uuid';
import type { PaymentChannel, SplitMode } from '@/types/board-payment';
import type { Cents } from '@/types/board-payment';

export interface ChargeContent {
  amount: Cents;
  split_mode: SplitMode;
  person: string;
  channel: PaymentChannel;
}

export interface IdempotencyRecord {
  key: string;
  content: ChargeContent;
  /** `unresolved`: sem resposta, 5xx ou em voo, e a cobrança pode ter nascido. Depois de 2xx ou 4xx a chave está gasta. */
  outcome: 'pending' | 'unresolved' | 'settled';
}

function isSameContent(left: ChargeContent, right: ChargeContent): boolean {
  return (
    left.amount === right.amount &&
    left.split_mode === right.split_mode &&
    left.person === right.person &&
    left.channel === right.channel
  );
}

/** A chave é por tentativa de conteúdo (RN-07): só se repete para o mesmo conteúdo que terminou sem resposta que conte. */
export function nextIdempotencyKey(previous: IdempotencyRecord | null, content: ChargeContent): IdempotencyRecord {
  if (previous !== null && previous.outcome === 'unresolved' && isSameContent(previous.content, content)) {
    return { ...previous, outcome: 'pending' };
  }

  return { key: randomUuid(), content, outcome: 'pending' };
}

export function withOutcome(record: IdempotencyRecord, outcome: 'unresolved' | 'settled'): IdempotencyRecord {
  return { ...record, outcome };
}
