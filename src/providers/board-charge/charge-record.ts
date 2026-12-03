import { PAYMENT_CHANNELS, type PaymentChannel, type SplitMode } from '@/types/board-payment';

const KEY_PREFIX = 'indoor:board-charge:';
const RECORD_VERSION = 1;
const SPLIT_MODES: readonly string[] = ['full', 'equal', 'custom'];

/**
 * O que este aparelho guarda da cobrança que criou, e nada além: nem nome, nem valor, nem código Pix, nem dado de
 * pagamento. O `cancel_token` é a prova de quem criou a cobrança, e este módulo é o único lugar de `src/` fora do serviço
 * e do provider que o nomeia.
 */
export interface ChargeRecord {
  v: 1;
  charge_id: string;
  cancel_token: string | null;
  channel: PaymentChannel;
  split_mode: SplitMode;
  /** Relógio local, para "Cobrança gerada às". */
  created_at: number;
}

function keyFor(movementId: string): string {
  return `${KEY_PREFIX}${movementId}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPaymentChannel(value: unknown): value is PaymentChannel {
  return typeof value === 'string' && (PAYMENT_CHANNELS as readonly string[]).includes(value);
}

function isSplitMode(value: unknown): value is SplitMode {
  return typeof value === 'string' && SPLIT_MODES.includes(value);
}

function parseRecord(raw: string): ChargeRecord | null {
  let value: unknown;

  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }

  if (
    !isRecord(value) ||
    value.v !== RECORD_VERSION ||
    typeof value.charge_id !== 'string' ||
    value.charge_id === '' ||
    !(value.cancel_token === null || typeof value.cancel_token === 'string') ||
    !isPaymentChannel(value.channel) ||
    !isSplitMode(value.split_mode) ||
    typeof value.created_at !== 'number' ||
    !Number.isFinite(value.created_at)
  ) {
    return null;
  }

  return {
    v: RECORD_VERSION,
    charge_id: value.charge_id,
    cancel_token: value.cancel_token,
    channel: value.channel,
    split_mode: value.split_mode,
    created_at: value.created_at,
  };
}

/** Só no cliente, depois da hidratação. Registro de versão ou formato desconhecido é descartado. */
export function readChargeRecord(movementId: string): ChargeRecord | null {
  try {
    const raw = window.sessionStorage.getItem(keyFor(movementId));

    if (raw === null) {
      return null;
    }

    const record = parseRecord(raw);

    if (record === null) {
      window.sessionStorage.removeItem(keyFor(movementId));
    }

    return record;
  } catch {
    return null;
  }
}

export function rememberChargeRecord(movementId: string, record: ChargeRecord): void {
  try {
    window.sessionStorage.setItem(keyFor(movementId), JSON.stringify(record));
  } catch {
    // sem storage (navegação privada, quiosque), a tentativa vale só em memória
  }
}

/** Com `chargeId`, só remove se o registro for dessa cobrança: o encerramento da velha não apaga o da nova. */
export function forgetChargeRecord(movementId: string, chargeId?: string): void {
  try {
    if (chargeId !== undefined) {
      const raw = window.sessionStorage.getItem(keyFor(movementId));
      const record = raw === null ? null : parseRecord(raw);

      if (record !== null && record.charge_id !== chargeId) {
        return;
      }
    }

    window.sessionStorage.removeItem(keyFor(movementId));
  } catch {
    // sem storage, não há o que remover
  }
}

/** A URL vence: um QR novo é outra mesa, e o registro das outras movimentações não vale mais. */
export function forgetOtherChargeRecords(movementId: string): void {
  try {
    const keep = keyFor(movementId);
    const stale: string[] = [];

    for (let index = 0; index < window.sessionStorage.length; index += 1) {
      const key = window.sessionStorage.key(index);

      if (key !== null && key.startsWith(KEY_PREFIX) && key !== keep) {
        stale.push(key);
      }
    }

    stale.forEach(key => window.sessionStorage.removeItem(key));
  } catch {
    // sem storage, não há o que remover
  }
}
