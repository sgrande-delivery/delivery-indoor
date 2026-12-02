import { AxiosRequestConfig, isAxiosError } from 'axios';
import type {
  BoardCharge,
  BoardChargePix,
  BoardChargeStatus,
  BoardChargeUpdatedPayload,
  CreateBoardChargeBody,
  CreatedBoardCharge,
} from '@/types/board-payment';
import { api } from './api';
import { readErrorCode } from './api-error-interceptor';

const IDEMPOTENCY_KEY_HEADER = 'Idempotency-Key';
const RETRY_AFTER_HEADER = 'retry-after';
const SERVER_ERROR_STATUS = 500;
const CONFLICT_STATUS = 409;
const FORBIDDEN_STATUS = 403;
const NOT_FOUND_STATUS = 404;
const UNPROCESSABLE_STATUS = 422;
const IN_FLIGHT_CODE = 'idempotency_key_in_flight';
const ALREADY_PAID_CODE = 'board_charge_already_paid';
const DEFAULT_RETRY_AFTER_MS = 1000;
const MAX_RETRY_AFTER_MS = 5000;
const MS_PER_SECOND = 1000;

const KNOWN_STATUSES: readonly string[] = ['pending', 'paid', 'refused', 'expired', 'canceled'];
const TERMINAL_STATUSES: readonly string[] = ['paid', 'refused', 'expired', 'canceled'];

export function boardChargeQueryKey(movementId: string, chargeId: string): readonly ['board-charge', string, string] {
  return ['board-charge', movementId, chargeId];
}

export class InvalidBoardChargeError extends Error {
  constructor(reason: string) {
    super(`resposta de /boardMovements/{id}/charges fora do contrato: ${reason}`);
    this.name = 'InvalidBoardChargeError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isKnownChargeStatus(status: string): status is BoardChargeStatus {
  return KNOWN_STATUSES.includes(status);
}

export function isTerminalChargeStatus(status: string): boolean {
  return TERMINAL_STATUSES.includes(status);
}

function readPix(value: unknown): BoardChargePix | undefined {
  if (!isRecord(value) || typeof value.copy_paste !== 'string' || value.copy_paste === '') {
    return undefined;
  }

  return {
    copy_paste: value.copy_paste,
    qr_code_base64:
      typeof value.qr_code_base64 === 'string' && value.qr_code_base64 !== '' ? value.qr_code_base64 : null,
  };
}

function readCharge(data: unknown): BoardCharge {
  if (!isRecord(data)) {
    throw new InvalidBoardChargeError('o corpo não é um objeto');
  }

  if (typeof data.id !== 'string' || typeof data.status !== 'string') {
    throw new InvalidBoardChargeError('id ou status ausente');
  }

  if (typeof data.amount !== 'number' || !Number.isInteger(data.amount)) {
    throw new InvalidBoardChargeError('amount não é inteiro em centavos');
  }

  const pix = readPix(data.pix);

  return {
    id: data.id,
    status: data.status,
    amount: data.amount,
    expires_at: typeof data.expires_at === 'string' ? data.expires_at : null,
    refusal_reason: typeof data.refusal_reason === 'string' ? data.refusal_reason : null,
    ...(pix ? { pix } : {}),
    ...(typeof data.redirect_url === 'string' ? { redirect_url: data.redirect_url } : {}),
  };
}

function chargesPath(movementId: string): string {
  return `/boardMovements/${encodeURIComponent(movementId)}/charges`;
}

export async function createBoardCharge(
  movementId: string,
  body: CreateBoardChargeBody,
  idempotencyKey: string
): Promise<CreatedBoardCharge> {
  const config: AxiosRequestConfig = { headers: { [IDEMPOTENCY_KEY_HEADER]: idempotencyKey } };
  const { data } = await api.post<unknown>(chargesPath(movementId), body, config);
  const charge = readCharge(data);

  if (!isRecord(data) || typeof data.cancel_token !== 'string') {
    throw new InvalidBoardChargeError('cancel_token ausente');
  }

  return {
    ...charge,
    amount_pending: typeof data.amount_pending === 'number' ? data.amount_pending : 0,
    cancel_token: data.cancel_token,
  };
}

/** O que o cache guarda: o 201 sem o que só sai na criação. O `cancel_token` é segredo de posse e não entra no cache (RN-15). */
export function toCachedCharge(created: CreatedBoardCharge): BoardCharge {
  return {
    id: created.id,
    status: created.status,
    amount: created.amount,
    expires_at: created.expires_at,
    refusal_reason: created.refusal_reason,
    ...(created.pix ? { pix: created.pix } : {}),
    ...(created.redirect_url ? { redirect_url: created.redirect_url } : {}),
  };
}

export async function fetchBoardCharge(movementId: string, chargeId: string): Promise<BoardCharge> {
  const { data } = await api.get<unknown>(`${chargesPath(movementId)}/${encodeURIComponent(chargeId)}`);

  return readCharge(data);
}

export interface CancelBoardChargeResult {
  status: 200 | 202;
  charge: BoardCharge;
}

export async function cancelBoardCharge(
  movementId: string,
  chargeId: string,
  cancelToken: string
): Promise<CancelBoardChargeResult> {
  const response = await api.post<unknown>(`${chargesPath(movementId)}/${encodeURIComponent(chargeId)}/cancel`, {
    cancel_token: cancelToken,
  });

  return { status: response.status === 202 ? 202 : 200, charge: readCharge(response.data) };
}

export function isBoardChargeUpdatedPayload(value: unknown): value is BoardChargeUpdatedPayload {
  return (
    isRecord(value) &&
    typeof value.charge_id === 'string' &&
    value.charge_id !== '' &&
    typeof value.status === 'string' &&
    typeof value.amount === 'number' &&
    Number.isInteger(value.amount) &&
    (value.expires_at === null || typeof value.expires_at === 'string')
  );
}

/**
 * O servidor grava a resposta 2xx e 4xx da chave e a repete; só a 5xx não. A chave se repete quando a cobrança pode ter
 * nascido sem o app saber: sem resposta, 5xx, ou a primeira tentativa ainda em voo.
 */
export function isChargeKeyReusable(error: unknown): boolean {
  // o 201 que chegou fora do contrato é cobrança que pode existir: repetir a chave devolve a mesma, e uma nova criaria outra
  if (error instanceof InvalidBoardChargeError) {
    return true;
  }

  if (!isAxiosError(error)) {
    return false;
  }

  if (!error.response) {
    return true;
  }

  return error.response.status >= SERVER_ERROR_STATUS || isIdempotencyInFlight(error);
}

export function isIdempotencyInFlight(error: unknown): boolean {
  return (
    isAxiosError(error) &&
    error.response?.status === CONFLICT_STATUS &&
    readErrorCode(error.response.data) === IN_FLIGHT_CODE
  );
}

/** O `Retry-After` do 409 em voo, em milissegundos, com teto: a espera é de uma vez só e o CTA segue em `loading`. */
export function readRetryAfterMs(error: unknown): number {
  if (!isAxiosError(error)) {
    return DEFAULT_RETRY_AFTER_MS;
  }

  const raw: unknown = error.response?.headers?.[RETRY_AFTER_HEADER];
  const seconds = typeof raw === 'string' || typeof raw === 'number' ? Number(raw) : Number.NaN;

  if (!Number.isFinite(seconds) || seconds < 0) {
    return DEFAULT_RETRY_AFTER_MS;
  }

  return Math.min(seconds * MS_PER_SECOND, MAX_RETRY_AFTER_MS);
}

export type CancelFailure = 'already_paid' | 'rejected' | 'not_found' | 'retryable';

/** O que cada resposta do cancelamento faz com a tentativa: paga, recusada pelo servidor, inexistente, ou de novo. */
export function classifyCancelFailure(error: unknown): CancelFailure {
  if (!isAxiosError(error) || !error.response) {
    return 'retryable';
  }

  const { status, data } = error.response;

  if (status === CONFLICT_STATUS && readErrorCode(data) === ALREADY_PAID_CODE) {
    return 'already_paid';
  }

  if (status === FORBIDDEN_STATUS || status === UNPROCESSABLE_STATUS) {
    return 'rejected';
  }

  if (status === NOT_FOUND_STATUS) {
    return 'not_found';
  }

  return 'retryable';
}
