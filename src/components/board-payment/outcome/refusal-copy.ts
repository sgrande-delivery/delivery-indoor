import type { BoardChargeRefusalReason } from '@/types/board-payment';

export interface RefusalCopy {
  title: string;
  support: string;
}

const UNKNOWN: RefusalCopy = {
  title: 'Não deu para concluir o pagamento',
  support: 'Tente outra forma de pagamento — nada foi cobrado.',
};

const REFUSAL_COPY: Record<BoardChargeRefusalReason, RefusalCopy> = {
  declined: {
    title: 'O banco recusou o pagamento',
    support: 'Tente outro cartão ou outra forma de pagamento — nada foi cobrado.',
  },
  invalid_card_data: {
    title: 'Confira os dados do cartão',
    support: 'Algum dado não confere. Revise e tente de novo.',
  },
  card_not_accepted: {
    title: 'Este cartão não é aceito aqui',
    support: 'Use outro cartão ou outra forma de pagamento.',
  },
  not_authorized: {
    title: 'O pagamento não foi autorizado',
    support: 'A autorização não foi concluída no app do banco. Tente de novo ou escolha outra forma.',
  },
  unavailable: {
    title: 'Esta forma está indisponível',
    support: 'Escolha outra forma de pagamento ou chame o garçom.',
  },
  temporarily_unavailable: {
    title: 'Falha passageira',
    support: 'Tente de novo em instantes.',
  },
  unknown: UNKNOWN,
};

function isKnownReason(reason: string): reason is BoardChargeRefusalReason {
  return Object.prototype.hasOwnProperty.call(REFUSAL_COPY, reason);
}

/** O motivo fora do conjunto, ou `null` em `refused`, usa a frase de `unknown`. */
export function resolveRefusalCopy(reason: string | null | undefined): RefusalCopy {
  return typeof reason === 'string' && isKnownReason(reason) ? REFUSAL_COPY[reason] : UNKNOWN;
}
