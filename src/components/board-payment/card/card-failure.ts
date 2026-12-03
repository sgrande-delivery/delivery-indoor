export type CardFailureKind = 'denied' | 'unknown_brand' | 'load_failed' | 'offline' | 'generic';

export interface CardFailureCopy {
  title: string;
  description: string;
}

/** Falha de tokenização: nenhuma cobrança nasceu. A recusa da cobrança é do `refusal_reason`. */
export const cardFailureCopy: Record<CardFailureKind, CardFailureCopy> = {
  denied: {
    title: 'Não conseguimos validar o cartão',
    description: 'Confira os dados ou use outra forma de pagamento — nada foi cobrado.',
  },
  unknown_brand: {
    title: 'Não reconhecemos a bandeira do cartão',
    description: 'Confira o número ou use outra forma de pagamento — nada foi cobrado.',
  },
  load_failed: {
    title: 'Não foi possível carregar o formulário do cartão',
    description: 'Confira a internet e tente de novo.',
  },
  offline: {
    title: 'Não foi possível validar o cartão',
    description: 'Sem conexão. Confira a internet e tente de novo.',
  },
  generic: {
    title: 'Não foi possível validar o cartão',
    description: 'Tente de novo.',
  },
};
