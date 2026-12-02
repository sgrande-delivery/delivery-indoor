import { isAxiosError } from 'axios';
import {
  PAYMENT_CHANNELS,
  type BoardPaymentOptions,
  Cents,
  GooglePayTokenization,
  PaymentChannel,
  PaymentChannelCapability,
  PaymentEnvironment,
  UnavailablePaymentChannel,
} from '@/types/board-payment';
import { api } from './api';
import { readErrorCode } from './api-error-interceptor';

const MOVEMENT_NOT_FOUND_CODE = 'board_movement_not_found';

export function boardPaymentOptionsQueryKey(id: string): readonly ['board-payment-options', string] {
  return ['board-payment-options', id];
}

/**
 * Valor que não é inteiro em `amount_due`, `amount_paid` ou `amount_pending` é o sinal de uma api ainda no formato antigo
 * (real). Multiplicar por 100 "por garantia" seria adivinhar a unidade de dinheiro, então o contrato quebrado vira erro.
 */
export class InvalidBoardPaymentOptionsError extends Error {
  constructor(reason: string) {
    super(`resposta de /boardMovements/{id}/payment-options fora do contrato: ${reason}`);
    this.name = 'InvalidBoardPaymentOptionsError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readCents(value: unknown, field: string): Cents {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new InvalidBoardPaymentOptionsError(`${field} não é inteiro em centavos`);
  }

  return value;
}

function readPendingCents(value: unknown): Cents {
  return value === undefined || value === null ? 0 : readCents(value, 'amount_pending');
}

function readPax(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 ? value : null;
}

function isPaymentChannel(value: unknown): value is PaymentChannel {
  return typeof value === 'string' && (PAYMENT_CHANNELS as readonly string[]).includes(value);
}

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(entry => typeof entry === 'string');
}

// `pending` que não é lista de texto some com o `google_pay`, e o canal fica bloqueado: nada é descartado em silêncio
function readGooglePay(value: unknown): GooglePayTokenization | undefined {
  if (!isRecord(value) || !isStringList(value.pending) || !isStringList(value.allowed_card_networks)) {
    return undefined;
  }

  const { gateway, gateway_merchant_id: gatewayMerchantId, merchant_id: merchantId } = value;

  if (typeof gateway !== 'string' || typeof gatewayMerchantId !== 'string' || typeof merchantId !== 'string') {
    return undefined;
  }

  return {
    gateway,
    gateway_merchant_id: gatewayMerchantId,
    merchant_id: merchantId,
    allowed_card_networks: value.allowed_card_networks,
    pending: value.pending,
  };
}

function readCapability(entry: unknown): PaymentChannelCapability | null {
  if (!isRecord(entry) || !isPaymentChannel(entry.channel) || typeof entry.provider !== 'string') {
    return null;
  }

  const googlePay = readGooglePay(entry.google_pay);

  return {
    channel: entry.channel,
    provider: entry.provider,
    environment: (entry.environment === 'production' ? 'production' : 'sandbox') satisfies PaymentEnvironment,
    homologated: entry.homologated === true,
    public_key: typeof entry.public_key === 'string' ? entry.public_key : null,
    ...(googlePay ? { google_pay: googlePay } : {}),
  };
}

function readUnavailable(entry: unknown): UnavailablePaymentChannel | null {
  if (
    !isRecord(entry) ||
    !isPaymentChannel(entry.channel) ||
    typeof entry.provider !== 'string' ||
    typeof entry.reason !== 'string'
  ) {
    return null;
  }

  return { channel: entry.channel, provider: entry.provider, reason: entry.reason };
}

function readList<T>(value: unknown, read: (entry: unknown) => T | null): T[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map(read).filter((entry): entry is T => entry !== null);
}

export async function fetchBoardPaymentOptions(id: string): Promise<BoardPaymentOptions> {
  const { data } = await api.get<unknown>(`/boardMovements/${encodeURIComponent(id)}/payment-options`);

  if (!isRecord(data)) {
    throw new InvalidBoardPaymentOptionsError('o corpo não é um objeto');
  }

  return {
    amount_due: readCents(data.amount_due, 'amount_due'),
    amount_paid: readCents(data.amount_paid, 'amount_paid'),
    amount_pending: readPendingCents(data.amount_pending),
    pax: readPax(data.pax),
    channels: readList(data.channels, readCapability),
    unavailable_channels: readList(data.unavailable_channels, readUnavailable),
  };
}

/** `amount_due` é o total da conta; o que falta pagar é este número. */
export function remainingCents(options: Pick<BoardPaymentOptions, 'amount_due' | 'amount_paid'>): Cents {
  return Math.max(0, options.amount_due - options.amount_paid);
}

/** O 404 da movimentação inexistente, de outra loja ou malformada. O da rota que ainda não subiu é outro erro comum. */
export function isBoardPaymentOptionsMovementGone(error: unknown): boolean {
  return (
    isAxiosError(error) &&
    error.response?.status === 404 &&
    readErrorCode(error.response.data) === MOVEMENT_NOT_FOUND_CODE
  );
}

export function isBoardPaymentOptionsNotFound(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 404;
}
