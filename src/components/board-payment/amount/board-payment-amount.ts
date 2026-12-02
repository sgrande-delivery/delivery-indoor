import type { AmountChoice, Cents, SplitMode } from '@/types/board-payment';

export type { AmountChoice, SplitMode };

// Regra de valor do pagamento, pura e em centavos inteiros (RN-11). Sem React e sem import em runtime, para rodar
// no Node sem build. É o único lugar do app que converte texto digitado em dinheiro.

export type AmountError = 'empty' | 'zero' | 'above_remaining';

export type ResolvedAmount =
  | { ok: true; amount: Cents; split_mode: SplitMode }
  | { ok: false; error: AmountError; split_mode: SplitMode };

export const MIN_SPLIT_PEOPLE = 2;
export const MAX_SPLIT_PEOPLE = 20;
export const MAX_AMOUNT_DIGITS = 9;

const NON_DIGITS = /\D/g;
const LEADING_ZEROS = /^0+(?=\d)/;

/**
 * Só dígitos, sem zeros à esquerda (`'000'` fica `'0'`) e no máximo `MAX_AMOUNT_DIGITS`. O campo guarda isto como estado
 * e nunca o texto formatado, para a máscara não brigar com o cursor.
 */
export function sanitizeAmountDigits(raw: string): string {
  return raw.replace(NON_DIGITS, '').replace(LEADING_ZEROS, '').slice(0, MAX_AMOUNT_DIGITS);
}

/**
 * A fronteira de conversão: cada dígito entra pelos centavos (`'5'` é R$ 0,05, `'5000'` é R$ 50,00), então não há
 * `float` nem multiplicação. Vazio é `null`. Colar `"50,00"` dá R$ 50,00 e colar `"50"` dá R$ 0,50.
 */
export function centsFromDigits(raw: string): Cents | null {
  const digits = sanitizeAmountDigits(raw);

  return digits === '' ? null : Number(digits);
}

/**
 * A parte de cada um, arredondada para cima e nunca acima do que falta: a última pessoa paga "tudo que falta" (R$ 47,71
 * depois de R$ 47,72), e arredondar para baixo deixaria um centavo órfão na conta. Divisão inteira, sem `float`.
 */
export function equalShareCents(remaining: Cents, people: number): Cents {
  if (remaining <= 0) {
    return 0;
  }

  const divisor = Number.isInteger(people) && people >= 1 ? people : 1;
  const quotient = Math.floor(remaining / divisor);
  const share = remaining % divisor === 0 ? quotient : quotient + 1;

  return Math.min(remaining, share);
}

/** Com `pax >= 2` o servidor decide e o app não pergunta; sem ele, pergunta a partir de `MIN_SPLIT_PEOPLE`. */
export function splitPeopleFor(pax: number | null): { people: number; fromServer: boolean } {
  if (pax !== null && Number.isInteger(pax) && pax >= MIN_SPLIT_PEOPLE) {
    return { people: pax, fromServer: true };
  }

  return { people: MIN_SPLIT_PEOPLE, fromServer: false };
}

function positive(amount: Cents, mode: SplitMode): ResolvedAmount {
  return amount > 0 ? { ok: true, amount, split_mode: mode } : { ok: false, error: 'zero', split_mode: mode };
}

/** O valor de agora, derivado do saldo de agora: nada aqui é guardado, para a releitura da conta valer sozinha (RN-01). */
export function resolveAmount(choice: AmountChoice, remaining: Cents): ResolvedAmount {
  if (choice.mode === 'full') {
    return positive(remaining, 'full');
  }

  if (choice.mode === 'equal') {
    return positive(equalShareCents(remaining, choice.people), 'equal');
  }

  const cents = centsFromDigits(choice.digits);

  if (cents === null) {
    return { ok: false, error: 'empty', split_mode: 'custom' };
  }

  if (cents === 0) {
    return { ok: false, error: 'zero', split_mode: 'custom' };
  }

  if (cents > remaining) {
    return { ok: false, error: 'above_remaining', split_mode: 'custom' };
  }

  return { ok: true, amount: cents, split_mode: 'custom' };
}
