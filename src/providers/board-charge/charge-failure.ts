import { isAxiosError } from 'axios';
import { readErrorCode } from '@/services/api-error-interceptor';
import { isIdempotencyInFlight } from '@/services/board-charge';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export type CreateFailureKind =
  | 'network'
  | 'server'
  | 'unknown'
  | 'validation'
  | 'business'
  | 'not_found'
  | 'board_closed_or_paid'
  | 'throttled';

export type ReadFailureKind = 'not_found' | 'transient';

const SERVER_ERROR_STATUS = 500;
const NOT_FOUND_STATUS = 404;
const CONFLICT_STATUS = 409;
const UNPROCESSABLE_STATUS = 422;
const TOO_MANY_REQUESTS_STATUS = 429;
// o `payload_mismatch` só chega numa chave reaproveitada, que o servidor já tem gravada e pode ter virado cobrança: repetir
// com chave nova poderia criar a segunda (RN-07), então é bug do app, como os outros de corpo
const VALIDATION_CODES: readonly string[] = [
  'unprocessable_entity',
  'raw_card_data_not_accepted',
  'board_charge_instrument_not_supported',
  'idempotency_key_payload_mismatch',
];
const MOVEMENT_NOT_FOUND_CODE = 'board_movement_not_found';

/**
 * A recusa da criação pelo status, e o `internal_code` só onde o status é ambíguo: o 409 tem dois sentidos (o da
 * idempotência e o da mesa) e o 422 tem os do corpo e os do negócio. O nome do código de negócio não decide nada: o
 * que a tela faz é reler o estado que ele descreve.
 */
export function classifyCreateFailure(error: unknown): CreateFailureKind {
  if (!isAxiosError(error) || !error.response) {
    return 'network';
  }

  const { status, data } = error.response;
  const code = readErrorCode(data);

  if (status >= SERVER_ERROR_STATUS) {
    return 'server';
  }

  if (status === TOO_MANY_REQUESTS_STATUS) {
    return 'throttled';
  }

  if (status === NOT_FOUND_STATUS) {
    return 'not_found';
  }

  if (status === CONFLICT_STATUS) {
    return isIdempotencyInFlight(error) ? 'unknown' : 'board_closed_or_paid';
  }

  if (status === UNPROCESSABLE_STATUS) {
    return code !== undefined && VALIDATION_CODES.includes(code) ? 'validation' : 'business';
  }

  return 'unknown';
}

/** A leitura da cobrança: o 404 é "não existe para esta mesa", e o resto (rede, 5xx) é falha de passagem. */
export function classifyReadFailure(error: unknown): ReadFailureKind {
  return isAxiosError(error) && error.response?.status === NOT_FOUND_STATUS ? 'not_found' : 'transient';
}

/** O 404 da leitura que diz que é a movimentação, e não a cobrança, que não existe. */
export function isMovementGoneFailure(error: unknown): boolean {
  return isAxiosError(error) && readErrorCode(error.response?.data) === MOVEMENT_NOT_FOUND_CODE;
}

/** Os nomes dos campos que a validação recusou, e nunca os valores: o que vai para o log não carrega dado da cobrança. */
export function readFailureFields(error: unknown): string[] {
  if (!isAxiosError(error) || !error.response) {
    return [];
  }

  const data: unknown = error.response.data;
  const detail = isRecord(data) ? data.detail : undefined;

  if (!isRecord(detail)) {
    return [];
  }

  const { fields } = detail;

  return Array.isArray(fields)
    ? fields.filter((field): field is string => typeof field === 'string')
    : Object.keys(detail);
}
