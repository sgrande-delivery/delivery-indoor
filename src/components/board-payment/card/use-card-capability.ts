'use client';

import { useMemo } from 'react';
import { useBoardPaymentOptions } from '@/hooks/use-board-payment-options';
import { useBoardSession } from '@/providers/board-session';
import type { PaymentChannelCapability } from '@/types/board-payment';
import { isPayable, resolvePaymentMethods } from '../options/payment-methods';
import { resolveCollector } from './collectors/collector-map';
import type { CardCollector } from './collectors/collector-types';

export interface CardCapability {
  capability: PaymentChannelCapability;
  collector: CardCollector;
}

/** O canal de cartão pagável de agora, do `payment-options` que o formulário já leu; `null` se deixou de existir. */
export function useCardCapability(): CardCapability | null {
  const session = useBoardSession();
  const { data } = useBoardPaymentOptions(session.status === 'ready' ? session.sessionId : null);

  return useMemo(() => {
    const method = data === undefined ? undefined : resolvePaymentMethods(data).find(entry => entry.key === 'card');

    if (method === undefined || !isPayable(method) || method.capability === null) {
      return null;
    }

    const collector = resolveCollector(method.capability.channel, method.capability.provider);

    return collector === null ? null : { capability: method.capability, collector };
  }, [data]);
}
