'use client';

import { useState } from 'react';
import { CartBarSummary, describeCartBar, STILL_PULSE_KEY } from '@/components/cart/describe-cart-bar';
import { useCart } from '@/components/cart/use-cart';
import { useCartItemCount } from '@/components/cart/use-cart-item-count';

/**
 * Alimenta a barra da sacola com a leitura que o shell já tem (`useCart`) e a máquina do pulso.
 *
 * Sem resposta, sem afirmação: enquanto a sacola nunca foi lida, o `summary` é `null`. O portão olha se
 * há `cart` em mãos, **não** `isError`: `useCart` pode ter dado **e** erro ao mesmo tempo (a releitura
 * que falha depois de uma mutação bem-sucedida), e no cardápio do celular a barra é a única porta para a
 * sacola, então sumir com itens conhecidos trancaria o cliente fora dela.
 *
 * O `pulseKey` só sobe quando a contagem **sobe**, e volta ao sentinela quando a contagem fica
 * desconhecida. No erro com dado a contagem continua conhecida e a chave não é tocada, então a
 * releitura que falha não causa pop.
 */

export interface CartBarState {
  summary: CartBarSummary | null;
  pulseKey: number;
}

export function useCartBar(): CartBarState {
  const { cart } = useCart();
  const count = useCartItemCount();
  const [lastKnownCount, setLastKnownCount] = useState<number | undefined>(undefined);
  const [pulseKey, setPulseKey] = useState(STILL_PULSE_KEY);

  // Ajuste de estado durante o render (e não em efeito): a chave já sobe no mesmo commit em que a
  // contagem muda, sem um quadro com a contagem nova e o pop antigo.
  if (count === undefined && pulseKey !== STILL_PULSE_KEY) {
    setPulseKey(STILL_PULSE_KEY);
  }

  // `lastKnownCount` NÃO é zerado junto com o `pulseKey`, de propósito. Na primeira adição, a sacola é
  // criada, o id entra no storage, a query troca de chave e passa por contagem desconhecida (chave
  // zerada) com `lastKnownCount` ainda em 0; a resposta traz 1 e `1 > 0` dá o pop. Zerá-lo mataria o
  // pop do primeiro item.
  if (count !== undefined && count !== lastKnownCount) {
    setLastKnownCount(count);

    if (lastKnownCount !== undefined && count > lastKnownCount) {
      setPulseKey(key => key + 1);
    }
  }

  if (!cart || !count) {
    return { summary: null, pulseKey };
  }

  return { summary: describeCartBar(count, cart.total), pulseKey };
}
