import { randomUuid } from '@/helpers/random-uuid';
import type { Cents, ChargeInstrument, PaymentChannel, SplitMode } from '@/types/board-payment';

export interface ChargeContent {
  amount: Cents;
  split_mode: SplitMode;
  person: string;
  channel: PaymentChannel;
  /** O token do cartão: é de uso único, e chave com token diferente é payload diferente (422 `idempotency_key_payload_mismatch`). */
  token: string | null;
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
    left.channel === right.channel &&
    left.token === right.token
  );
}

export function readInstrumentToken(instrument: ChargeInstrument): string | null {
  return instrument.kind === 'pix' ? null : (instrument.token ?? null);
}

/** A chave é por tentativa de conteúdo (RN-07): só se repete para o mesmo conteúdo que terminou sem resposta que conte. */
export function nextIdempotencyKey(previous: IdempotencyRecord | null, content: ChargeContent): IdempotencyRecord {
  if (previous !== null && previous.outcome === 'unresolved' && isSameContent(previous.content, content)) {
    return { ...previous, outcome: 'pending' };
  }

  return { key: randomUuid(), content, outcome: 'pending' };
}

/** Com a chave gasta o token também sai da memória: ele só vive enquanto a chave pode ser repetida. */
export function withOutcome(record: IdempotencyRecord, outcome: 'unresolved' | 'settled'): IdempotencyRecord {
  return outcome === 'settled'
    ? { ...record, content: { ...record.content, token: null }, outcome }
    : { ...record, outcome };
}
