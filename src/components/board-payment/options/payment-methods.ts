import type {
  BoardPaymentOptions,
  PaymentChannelCapability,
  PaymentMethodKey,
  UnavailablePaymentChannel,
} from '@/types/board-payment';

/** Os quatro canais que o design desenha, na ordem em que aparecem. `wallet_picpay` e `wallet_mercadopago` ficam de fora. */
export const PAYMENT_METHOD_KEYS: readonly PaymentMethodKey[] = ['pix', 'card', 'wallet_googlepay', 'wallet_nupay'];

export type PaymentPlacement = 'page' | 'sheet' | 'column';
export type PaymentMethodBlock = 'server' | 'not_homologated' | 'no_public_key' | 'no_collector' | 'googlepay_pending';

export interface PaymentMethodOption {
  key: PaymentMethodKey;
  /** `null` quando o canal só existe em `unavailable_channels`. */
  capability: PaymentChannelCapability | null;
  /** `null` é pagável. */
  block: PaymentMethodBlock | null;
  serverReason: string | null;
}

/** Hoje só o Mercado Pago tem coletor de cartão no app. */
const CARD_COLLECTOR_PROVIDERS: readonly string[] = ['mercadopago'];

function findServerReason(options: BoardPaymentOptions, capability: PaymentChannelCapability): string | null {
  const unavailable = options.unavailable_channels.find(
    entry => entry.channel === capability.channel && entry.provider === capability.provider
  );

  return unavailable?.reason ?? null;
}

function resolveBlock(capability: PaymentChannelCapability, serverReason: string | null): PaymentMethodBlock | null {
  if (serverReason !== null) {
    return 'server';
  }

  if (!capability.homologated) {
    return 'not_homologated';
  }

  if (capability.channel === 'card' && capability.public_key === null) {
    return 'no_public_key';
  }

  if (capability.channel === 'card' && !CARD_COLLECTOR_PROVIDERS.includes(capability.provider)) {
    return 'no_collector';
  }

  if (
    capability.channel === 'wallet_googlepay' &&
    (capability.google_pay === undefined || capability.google_pay.pending.length > 0)
  ) {
    return 'googlepay_pending';
  }

  return null;
}

function fromCapability(
  key: PaymentMethodKey,
  capability: PaymentChannelCapability,
  options: BoardPaymentOptions
): PaymentMethodOption {
  const serverReason = findServerReason(options, capability);

  return { key, capability, block: resolveBlock(capability, serverReason), serverReason };
}

function fromUnavailable(key: PaymentMethodKey, entry: UnavailablePaymentChannel): PaymentMethodOption {
  return { key, capability: null, block: 'server', serverReason: entry.reason };
}

/**
 * Uma entrada por canal, na ordem do design. Com mais de um provedor para o mesmo canal vale o primeiro pagável na
 * ordem do servidor, e sem nenhum pagável, o primeiro indisponível. Canal que o servidor não mandou não aparece.
 */
export function resolvePaymentMethods(options: BoardPaymentOptions): PaymentMethodOption[] {
  const methods: PaymentMethodOption[] = [];

  for (const key of PAYMENT_METHOD_KEYS) {
    const candidates = [
      ...options.channels
        .filter(capability => capability.channel === key)
        .map(capability => fromCapability(key, capability, options)),
      ...options.unavailable_channels.filter(entry => entry.channel === key).map(entry => fromUnavailable(key, entry)),
    ];
    const chosen = candidates.find(candidate => candidate.block === null) ?? candidates[0];

    if (chosen !== undefined) {
      methods.push(chosen);
    }
  }

  return methods;
}

export function isPayable(method: PaymentMethodOption): boolean {
  return method.block === null;
}

/** A escolha do cliente se ainda é pagável; senão a primeira pagável na ordem do design; senão nenhuma. */
export function resolveSelectedMethod(
  preferred: PaymentMethodKey | null,
  methods: readonly PaymentMethodOption[]
): PaymentMethodKey | null {
  const payable = methods.filter(isPayable);

  if (preferred !== null && payable.some(method => method.key === preferred)) {
    return preferred;
  }

  return payable[0]?.key ?? null;
}
