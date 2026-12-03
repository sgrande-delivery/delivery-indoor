import type { CardSecureFieldName, CollectorFailureKind } from '../collector-types';

const NUMBER_FALLBACK = 'Número do cartão inválido.';
const EXPIRATION_FALLBACK = 'Validade inválida. Use MM/AA.';
const CVV_FALLBACK = 'Código de segurança inválido.';

const FIELD_FALLBACKS: Record<CardSecureFieldName, string> = {
  number: NUMBER_FALLBACK,
  expiration_date: EXPIRATION_FALLBACK,
  cvv: CVV_FALLBACK,
};

const FIELD_MESSAGES: Record<CardSecureFieldName, Record<string, string>> = {
  number: {
    invalid_type: 'Use só números no número do cartão.',
    invalid_length: 'Número do cartão incompleto.',
    invalid_value: NUMBER_FALLBACK,
  },
  expiration_date: {
    invalid_type: EXPIRATION_FALLBACK,
    invalid_length: EXPIRATION_FALLBACK,
    invalid_value: EXPIRATION_FALLBACK,
  },
  cvv: {
    invalid_type: CVV_FALLBACK,
    invalid_length: CVV_FALLBACK,
  },
};

export function translateFieldCause(field: CardSecureFieldName, cause: string | undefined): string {
  return (cause !== undefined ? FIELD_MESSAGES[field][cause] : undefined) ?? FIELD_FALLBACKS[field];
}

export interface CardTokenRejection {
  kind: CollectorFailureKind;
  causes: string[];
}

function readCauses(error: unknown): string[] {
  if (Array.isArray(error)) {
    return error.flatMap(readCauses);
  }

  if (typeof error !== 'object' || error === null) {
    return [];
  }

  const record = error as { cause?: unknown; code?: unknown; error?: unknown };

  if (Array.isArray(record.cause)) {
    return record.cause.flatMap(readCauses);
  }

  return [record.cause, record.code, record.error]
    .filter((value): value is string | number => typeof value === 'string' || typeof value === 'number')
    .map(String);
}

/** Um objeto que não é `Error` é a rejeição do provedor (dado do cartão que não vale); `Error` é falha de rede ou de carga. */
export function classifyCardTokenRejection(error: unknown): CardTokenRejection {
  const causes = readCauses(error);
  const isStructured =
    Array.isArray(error) || (typeof error === 'object' && error !== null && !(error instanceof Error));

  if (isStructured) {
    return { kind: 'denied', causes };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { kind: 'offline', causes };
  }

  return { kind: 'generic', causes };
}

/** Só o tipo e os códigos de causa do provedor (como `E301`) vão ao log: nada do cartão nem do titular. */
export function reportCardTokenRejection(rejection: CardTokenRejection): void {
  void fetch('/api/log', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      source: 'mercadopago-card-token',
      code: rejection.kind,
      message: rejection.causes.join(','),
      url: window.location.origin + window.location.pathname,
      timestamp: new Date().toISOString(),
    }),
    keepalive: true,
  }).catch(() => undefined);
}
